import { roomState } from './roomState.js';

export const registerWhiteboardHandlers = (io, socket) => {
  // Stroke received from a client
  socket.on('wb-draw', (stroke) => {
    const meta = roomState.socketToRoom.get(socket.id);
    if (!meta) return;

    const strokeWithUser = {
      ...stroke,
      userId: meta.userId,
      socketId: socket.id,
      timestamp: Date.now()
    };

    roomState.addWhiteboardStroke(meta.roomId, strokeWithUser);

    // Broadcast stroke to everyone else in the room
    socket.to(meta.roomId).emit('wb-draw', strokeWithUser);
  });

  // Client requests initial or refreshed whiteboard state
  socket.on('wb-request-state', () => {
    const meta = roomState.socketToRoom.get(socket.id);
    if (!meta) return;

    const strokes = roomState.getWhiteboardState(meta.roomId);
    socket.emit('wb-state-sync', { strokes });
  });

  // Client clears whiteboard
  socket.on('wb-clear', () => {
    const meta = roomState.socketToRoom.get(socket.id);
    if (!meta) return;

    roomState.clearWhiteboard(meta.roomId);
    io.to(meta.roomId).emit('wb-cleared');
  });

  // Client requests undo
  socket.on('wb-undo', () => {
    const meta = roomState.socketToRoom.get(socket.id);
    if (!meta) return;

    roomState.undoWhiteboardStroke(meta.roomId, meta.userId);
    const updatedStrokes = roomState.getWhiteboardState(meta.roomId);
    io.to(meta.roomId).emit('wb-state-sync', { strokes: updatedStrokes });
  });

  // Collaborative live cursor sharing
  socket.on('wb-cursor', ({ x, y, userName, color }) => {
    const meta = roomState.socketToRoom.get(socket.id);
    if (!meta) return;

    socket.to(meta.roomId).emit('wb-cursor', {
      socketId: socket.id,
      x,
      y,
      userName,
      color
    });
  });
};
