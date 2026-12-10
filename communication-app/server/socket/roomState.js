// In-memory active room registry
class RoomState {
  constructor() {
    // roomId -> Map<socketId, { socketId, userId, userName, userAvatar, role, isMuted, isVideoOff, isScreenSharing }>
    this.activeRooms = new Map();

    // roomId -> Map<socketId, { socketId, userId, userName, userAvatar, requestedAt }>
    this.waitingRooms = new Map();

    // roomId -> Array<drawCommand>
    this.whiteboards = new Map();

    // roomId -> { socketId, userId, userName } | null
    this.screenSharers = new Map();

    // socketId -> { roomId, userId, role }
    this.socketToRoom = new Map();
  }

  getRoomParticipants(roomId) {
    const room = this.activeRooms.get(roomId);
    if (!room) return [];
    return Array.from(room.values());
  }

  getWaitingParticipants(roomId) {
    const waiting = this.waitingRooms.get(roomId);
    if (!waiting) return [];
    return Array.from(waiting.values());
  }

  addParticipant(roomId, socketId, userData) {
    if (!this.activeRooms.has(roomId)) {
      this.activeRooms.set(roomId, new Map());
    }
    const participant = {
      socketId,
      userId: userData.userId,
      userName: userData.userName || 'Anonymous',
      userAvatar: userData.userAvatar || null,
      role: userData.role || 'participant',
      isMuted: userData.isMuted ?? false,
      isVideoOff: userData.isVideoOff ?? false,
      isScreenSharing: false,
      joinedAt: new Date().toISOString()
    };
    this.activeRooms.get(roomId).set(socketId, participant);
    this.socketToRoom.set(socketId, { roomId, userId: userData.userId, role: participant.role });
    return participant;
  }

  updateParticipantMedia(roomId, socketId, mediaState) {
    const room = this.activeRooms.get(roomId);
    if (!room) return null;
    const participant = room.get(socketId);
    if (participant) {
      if (typeof mediaState.isMuted === 'boolean') participant.isMuted = mediaState.isMuted;
      if (typeof mediaState.isVideoOff === 'boolean') participant.isVideoOff = mediaState.isVideoOff;
      if (typeof mediaState.isScreenSharing === 'boolean') participant.isScreenSharing = mediaState.isScreenSharing;
    }
    return participant;
  }

  removeParticipant(socketId) {
    const meta = this.socketToRoom.get(socketId);
    if (!meta) return null;
    const { roomId, userId, role } = meta;

    const room = this.activeRooms.get(roomId);
    let removed = null;
    if (room) {
      removed = room.get(socketId);
      room.delete(socketId);
      if (room.size === 0) {
        this.activeRooms.delete(roomId);
        // Retain whiteboard for reconnection resilience; cleaned up on server restart or meeting end
        this.waitingRooms.delete(roomId);
        this.screenSharers.delete(roomId);
      }
    }

    // Check if was in waiting room
    const waiting = this.waitingRooms.get(roomId);
    if (waiting) {
      waiting.delete(socketId);
    }

    // Check if was screen sharing
    const screenShare = this.screenSharers.get(roomId);
    if (screenShare && screenShare.socketId === socketId) {
      this.screenSharers.delete(roomId);
    }

    this.socketToRoom.delete(socketId);
    return { roomId, userId, role, removed };
  }

  // Waiting room methods
  addToWaitingRoom(roomId, socketId, userData) {
    if (!this.waitingRooms.has(roomId)) {
      this.waitingRooms.set(roomId, new Map());
    }
    const applicant = {
      socketId,
      userId: userData.userId,
      userName: userData.userName || 'Anonymous',
      userAvatar: userData.userAvatar || null,
      requestedAt: new Date().toISOString()
    };
    this.waitingRooms.get(roomId).set(socketId, applicant);
    this.socketToRoom.set(socketId, { roomId, userId: userData.userId, role: 'waiting' });
    return applicant;
  }

  removeFromWaitingRoom(roomId, targetSocketId) {
    const waiting = this.waitingRooms.get(roomId);
    if (!waiting) return null;
    const applicant = waiting.get(targetSocketId);
    if (applicant) {
      waiting.delete(targetSocketId);
      this.socketToRoom.delete(targetSocketId);
    }
    return applicant;
  }

  // Whiteboard buffer
  getWhiteboardState(roomId) {
    return this.whiteboards.get(roomId) || [];
  }

  addWhiteboardStroke(roomId, stroke) {
    if (!this.whiteboards.has(roomId)) {
      this.whiteboards.set(roomId, []);
    }
    const strokes = this.whiteboards.get(roomId);
    strokes.push(stroke);
    // Limit strokes in memory to 2000 per room
    if (strokes.length > 2000) {
      strokes.shift();
    }
    return stroke;
  }

  clearWhiteboard(roomId) {
    this.whiteboards.set(roomId, []);
  }

  undoWhiteboardStroke(roomId, userId) {
    const strokes = this.whiteboards.get(roomId);
    if (!strokes || strokes.length === 0) return null;
    // Find last stroke by this user or just pop last
    for (let i = strokes.length - 1; i >= 0; i--) {
      if (!userId || strokes[i].userId === userId) {
        const removed = strokes.splice(i, 1)[0];
        return removed;
      }
    }
    return strokes.pop();
  }
}

export const roomState = new RoomState();
