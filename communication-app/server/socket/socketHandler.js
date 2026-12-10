import { Server } from 'socket.io';
import { registerSignalingHandlers } from './signalingHandler.js';
import { registerRoomHandlers } from './roomHandler.js';
import { registerWhiteboardHandlers } from './whiteboardHandler.js';
import { registerChatHandlers } from './chatHandler.js';

export const initSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    },
    pingTimeout: 30000,
    pingInterval: 10000
  });

  io.on('connection', (socket) => {
    // Register domain handlers
    registerSignalingHandlers(io, socket);
    registerRoomHandlers(io, socket);
    registerWhiteboardHandlers(io, socket);
    registerChatHandlers(io, socket);
  });

  return io;
};
