export const registerSignalingHandlers = (io, socket) => {
  // Client sends WebRTC offer to another specific peer in the room
  socket.on('signal-offer', ({ targetSocketId, offer }) => {
    if (!targetSocketId || !offer) return;
    io.to(targetSocketId).emit('signal-offer', {
      senderSocketId: socket.id,
      offer
    });
  });

  // Client responds with WebRTC answer to the peer that made the offer
  socket.on('signal-answer', ({ targetSocketId, answer }) => {
    if (!targetSocketId || !answer) return;
    io.to(targetSocketId).emit('signal-answer', {
      senderSocketId: socket.id,
      answer
    });
  });

  // Client trickles an ICE candidate to a specific peer
  socket.on('signal-ice', ({ targetSocketId, candidate }) => {
    if (!targetSocketId || !candidate) return;
    io.to(targetSocketId).emit('signal-ice', {
      senderSocketId: socket.id,
      candidate
    });
  });
};
