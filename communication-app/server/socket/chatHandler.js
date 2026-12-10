import { roomState } from './roomState.js';
import { MessageModel } from '../config/database.js';

export const registerChatHandlers = (io, socket) => {
  // Send chat message
  socket.on('chat-send', async ({ content }) => {
    const meta = roomState.socketToRoom.get(socket.id);
    if (!meta || !content || !content.trim()) return;

    const participant = roomState.activeRooms.get(meta.roomId)?.get(socket.id);
    const senderName = participant?.userName || 'Participant';
    const senderAvatar = participant?.userAvatar || null;

    try {
      const message = await MessageModel.create({
        meetingCode: meta.roomId,
        senderId: meta.userId,
        senderName,
        senderAvatar,
        content: content.trim()
      });

      // Broadcast to all participants in room including sender
      io.to(meta.roomId).emit('chat-message', message);
    } catch (err) {
      console.error('[Chat Save Error]:', err);
    }
  });

  // Typing indicator
  socket.on('chat-typing', ({ isTyping }) => {
    const meta = roomState.socketToRoom.get(socket.id);
    if (!meta) return;

    const participant = roomState.activeRooms.get(meta.roomId)?.get(socket.id);
    socket.to(meta.roomId).emit('peer-typing', {
      socketId: socket.id,
      userId: meta.userId,
      userName: participant?.userName || 'Someone',
      isTyping: !!isTyping
    });
  });

  // File shared broadcast
  socket.on('file-shared', (fileRecord) => {
    const meta = roomState.socketToRoom.get(socket.id);
    if (!meta || !fileRecord) return;

    io.to(meta.roomId).emit('file-shared-broadcast', {
      file: fileRecord,
      sharedBy: fileRecord.uploaderName || 'Participant'
    });
  });
};
