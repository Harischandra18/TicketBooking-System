import { Server } from 'socket.io';

export const emitSeatUpdate = (io, eventId, seats) => {
  if (io && eventId) {
    io.to(`event:${eventId}`).emit('seats-updated', seats);
  }
};

export const setupSeatSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      methods: ['GET', 'POST']
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socket.on('join-event', (eventId) => {
      socket.join(`event:${eventId}`);
      console.log(`Socket ${socket.id} joined room event:${eventId}`);
    });

    socket.on('leave-event', (eventId) => {
      socket.leave(`event:${eventId}`);
      console.log(`Socket ${socket.id} left room event:${eventId}`);
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });

  return io;
};
