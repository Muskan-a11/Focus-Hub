const socketIO = require('socket.io');

let io;

const init = (server, corsOrigins) => {
  io = socketIO(server, {
    cors: {
      origin: corsOrigins,
      methods: ['GET', 'POST'],
      credentials: true
    }
  });

  io.on('connection', (socket) => {
    // console.log('Client connected:', socket.id);

    // Join user-specific room for private updates
    socket.on('join', (userId) => {
      if (userId) {
        socket.join(userId);
        // console.log(`Socket ${socket.id} joined room ${userId}`);
      }
    });

    socket.on('disconnect', () => {
      // console.log('Client disconnected');
    });
  });

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error('Socket.io not initialized!');
  }
  return io;
};

module.exports = { init, getIO };
