import { roomState } from './roomState.js';
import { MeetingModel, ParticipantModel } from '../config/database.js';

export const registerRoomHandlers = (io, socket) => {
  // Join Room directly (Public room, Passcode verified, or Host)
  socket.on('join-room', async ({ roomId, user, role }) => {
    if (!roomId || !user) return;
    const cleanRoomId = roomId.toLowerCase().trim();

    // Verify room exists in database
    const meeting = await MeetingModel.findByCode(cleanRoomId);
    if (!meeting) {
      return socket.emit('error-message', { message: 'Meeting room not found' });
    }
    if (meeting.isEnded) {
      return socket.emit('error-message', { message: 'This meeting has ended' });
    }

    const assignedRole = meeting.hostId === user.id ? 'host' : (role || 'participant');

    // Add socket to Socket.IO room channel
    socket.join(cleanRoomId);

    // Register participant in in-memory state
    const participant = roomState.addParticipant(cleanRoomId, socket.id, {
      userId: user.id,
      userName: user.name,
      userAvatar: user.avatarUrl,
      role: assignedRole,
      isMuted: user.isMuted ?? false,
      isVideoOff: user.isVideoOff ?? false
    });

    // Record participant join in database
    await ParticipantModel.add({
      meetingId: meeting.id,
      meetingCode: cleanRoomId,
      userId: user.id,
      userName: user.name,
      role: assignedRole
    });

    // Get current list of participants in room (excluding the joining user)
    const allParticipants = roomState.getRoomParticipants(cleanRoomId);
    const existingPeers = allParticipants.filter(p => p.socketId !== socket.id);

    // Send the joining user the list of existing peers to connect with
    socket.emit('room-joined', {
      roomId: cleanRoomId,
      meeting: {
        id: meeting.id,
        code: meeting.code,
        title: meeting.title,
        hostId: meeting.hostId,
        hostName: meeting.hostName,
        accessType: meeting.accessType
      },
      self: participant,
      existingPeers,
      screenSharer: roomState.screenSharers.get(cleanRoomId) || null,
      waitingCount: roomState.getWaitingParticipants(cleanRoomId).length
    });

    // Notify all existing peers in the room that a new peer has joined
    socket.to(cleanRoomId).emit('peer-joined', {
      peer: participant
    });

    // If host joins, send any waiting room applicants
    if (assignedRole === 'host') {
      const waitingList = roomState.getWaitingParticipants(cleanRoomId);
      socket.emit('waiting-room-list', { waitingList });
    }

    console.log(`[Socket] User ${user.name} (${socket.id}) joined room ${cleanRoomId} as ${assignedRole}`);
  });

  // Request to join room (Waiting Room Lobby)
  socket.on('request-join', async ({ roomId, user }) => {
    if (!roomId || !user) return;
    const cleanRoomId = roomId.toLowerCase().trim();

    const meeting = await MeetingModel.findByCode(cleanRoomId);
    if (!meeting) {
      return socket.emit('error-message', { message: 'Meeting room not found' });
    }
    if (meeting.isEnded) {
      return socket.emit('error-message', { message: 'This meeting has ended' });
    }

    const applicant = roomState.addToWaitingRoom(cleanRoomId, socket.id, {
      userId: user.id,
      userName: user.name,
      userAvatar: user.avatarUrl
    });

    // Notify applicant they are in the waiting room
    socket.emit('waiting-room-queued', {
      message: 'You have entered the waiting room. The host will admit you shortly.',
      meeting: {
        code: meeting.code,
        title: meeting.title,
        hostName: meeting.hostName
      }
    });

    // Notify host(s) in the room
    const hostParticipants = roomState.getRoomParticipants(cleanRoomId).filter(p => p.role === 'host');
    for (const host of hostParticipants) {
      io.to(host.socketId).emit('waiting-room-request', { applicant });
    }

    console.log(`[Socket] Applicant ${user.name} queued in waiting room for ${cleanRoomId}`);
  });

  // Host admits waiting participant
  socket.on('admit-user', ({ roomId, targetSocketId }) => {
    if (!roomId || !targetSocketId) return;
    const cleanRoomId = roomId.toLowerCase().trim();

    // Verify sender is host
    const senderMeta = roomState.socketToRoom.get(socket.id);
    if (!senderMeta || senderMeta.role !== 'host') {
      return socket.emit('error-message', { message: 'Only hosts can admit participants' });
    }

    const applicant = roomState.removeFromWaitingRoom(cleanRoomId, targetSocketId);
    if (applicant) {
      // Notify the admitted applicant so their client triggers join-room
      io.to(targetSocketId).emit('admitted-by-host', { roomId: cleanRoomId });

      // Notify host of updated waiting list
      socket.emit('waiting-room-list', {
        waitingList: roomState.getWaitingParticipants(cleanRoomId)
      });
    }
  });

  // Host rejects waiting participant
  socket.on('reject-user', ({ roomId, targetSocketId }) => {
    if (!roomId || !targetSocketId) return;
    const cleanRoomId = roomId.toLowerCase().trim();

    const senderMeta = roomState.socketToRoom.get(socket.id);
    if (!senderMeta || senderMeta.role !== 'host') {
      return socket.emit('error-message', { message: 'Only hosts can reject participants' });
    }

    const applicant = roomState.removeFromWaitingRoom(cleanRoomId, targetSocketId);
    if (applicant) {
      io.to(targetSocketId).emit('rejected-by-host', {
        message: 'The host has declined your request to join this meeting.'
      });
      socket.emit('waiting-room-list', {
        waitingList: roomState.getWaitingParticipants(cleanRoomId)
      });
    }
  });

  // Media state toggle (mic / video)
  socket.on('media-toggle', ({ isMuted, isVideoOff }) => {
    const meta = roomState.socketToRoom.get(socket.id);
    if (!meta) return;

    const updated = roomState.updateParticipantMedia(meta.roomId, socket.id, { isMuted, isVideoOff });
    if (updated) {
      io.to(meta.roomId).emit('peer-media-updated', {
        socketId: socket.id,
        isMuted: updated.isMuted,
        isVideoOff: updated.isVideoOff
      });
    }
  });

  // Active speaker detection broadcast
  socket.on('active-speaker', ({ isSpeaking }) => {
    const meta = roomState.socketToRoom.get(socket.id);
    if (!meta) return;
    socket.to(meta.roomId).emit('peer-speaker-status', {
      socketId: socket.id,
      isSpeaking: !!isSpeaking
    });
  });

  // Screen share toggle
  socket.on('screen-share-toggle', ({ isSharing }) => {
    const meta = roomState.socketToRoom.get(socket.id);
    if (!meta) return;
    const { roomId } = meta;

    if (isSharing) {
      const participant = roomState.activeRooms.get(roomId)?.get(socket.id);
      roomState.screenSharers.set(roomId, {
        socketId: socket.id,
        userId: meta.userId,
        userName: participant?.userName || 'Participant'
      });
      roomState.updateParticipantMedia(roomId, socket.id, { isScreenSharing: true });
      io.to(roomId).emit('screen-share-changed', {
        isSharing: true,
        sharer: roomState.screenSharers.get(roomId)
      });
    } else {
      roomState.screenSharers.delete(roomId);
      roomState.updateParticipantMedia(roomId, socket.id, { isScreenSharing: false });
      io.to(roomId).emit('screen-share-changed', {
        isSharing: false,
        sharer: null
      });
    }
  });

  // Host mutes a participant
  socket.on('mute-participant', ({ targetSocketId }) => {
    const meta = roomState.socketToRoom.get(socket.id);
    if (!meta || meta.role !== 'host') return;
    io.to(targetSocketId).emit('force-mute-by-host');
  });

  // Host kicks a participant
  socket.on('kick-participant', ({ targetSocketId }) => {
    const meta = roomState.socketToRoom.get(socket.id);
    if (!meta || meta.role !== 'host') return;
    io.to(targetSocketId).emit('kicked-by-host', {
      message: 'You have been removed from the meeting by the host.'
    });
  });

  // Host ends meeting for everyone
  socket.on('end-meeting-all', async () => {
    const meta = roomState.socketToRoom.get(socket.id);
    if (!meta || meta.role !== 'host') return;
    const { roomId } = meta;

    await MeetingModel.endMeeting(roomId);
    io.to(roomId).emit('meeting-ended-all', {
      message: 'The host has ended this meeting.'
    });
  });

  // Leave room voluntarily
  socket.on('leave-room', async () => {
    handleUserLeave(io, socket);
  });

  // Disconnect handler
  socket.on('disconnect', () => {
    handleUserLeave(io, socket);
  });
};

const handleUserLeave = async (io, socket) => {
  const result = roomState.removeParticipant(socket.id);
  if (!result) return;

  const { roomId, userId, role, removed } = result;

  if (role === 'waiting') {
    // Notify host(s) of updated waiting room list
    const hostParticipants = roomState.getRoomParticipants(roomId).filter(p => p.role === 'host');
    const waitingList = roomState.getWaitingParticipants(roomId);
    for (const host of hostParticipants) {
      io.to(host.socketId).emit('waiting-room-list', { waitingList });
    }
    return;
  }

  // Record left in database
  await ParticipantModel.markLeft(roomId, userId);

  // Notify remaining peers
  io.to(roomId).emit('peer-left', {
    socketId: socket.id,
    userId,
    userName: removed?.userName || 'Participant'
  });

  // If leaving peer was sharing screen, reset screen share
  const activeSharer = roomState.screenSharers.get(roomId);
  if (activeSharer && activeSharer.socketId === socket.id) {
    roomState.screenSharers.delete(roomId);
    io.to(roomId).emit('screen-share-changed', {
      isSharing: false,
      sharer: null
    });
  }

  console.log(`[Socket] User ${removed?.userName || socket.id} left room ${roomId}`);
};
