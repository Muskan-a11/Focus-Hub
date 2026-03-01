const express = require('express');
const { createServer } = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const cron = require('node-cron');
const axios = require('axios');
require('dotenv').config();

const { authenticateSocket } = require('./middleware/auth');
const roomManager = require('./utils/roomManager');
const chatRoutes = require('./routes/chat');
const aiRoutes = require('./routes/ai');
const env = require('./config/env');
const logger = require('./config/logger');

const app = express();
const server = createServer(app);

// Socket.io setup with CORS
const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim()) : ['http://localhost:5173'],
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Middleware
app.use(helmet());
app.use(helmet());
app.use(morgan('combined', { stream: logger.stream }));
// Parse CORS origins from environment variable
const corsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map(origin => origin.trim())
  : ['http://localhost:5173'];

app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);

    if (corsOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: { message: 'Too many requests from this IP, please try again later' }
});

app.use(globalLimiter);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/chat', chatRoutes);
app.use('/api/chat/ai', aiRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'FocusHub Chat Server is running',
    timestamp: new Date().toISOString()
  });
});

// Socket.io authentication middleware
io.use(authenticateSocket);

// Socket.io connection handling
io.on('connection', (socket) => {
  logger.info(`User connected: ${socket.user.name} (${socket.user._id})`);

  // Add user to active users
  roomManager.addUser(socket.user._id, socket.id);

  // Join user to their rooms
  socket.on('join-rooms', async (callback) => {
    try {
      const rooms = await roomManager.getUserRooms(socket.user._id);

      rooms.forEach(room => {
        socket.join(room.roomId);
        roomManager.addUserToRoom(room.roomId, socket.user._id);
      });

      // Emit user joined event to all rooms
      rooms.forEach(room => {
        socket.to(room.roomId).emit('user-joined', {
          userId: socket.user._id,
          name: socket.user.name,
          avatar: socket.user.avatar
        });
      });

      if (callback) {
        callback({ success: true, rooms: rooms.length });
      }
    } catch (error) {
      logger.error(`Error joining rooms: ${error.message}`);
      if (callback) {
        callback({ success: false, error: error.message });
      }
    }
  });

  // Join specific room
  socket.on('join-room', async (roomId, callback) => {
    try {
      // Check if user is member of the room
      const userRooms = await roomManager.getUserRooms(socket.user._id);
      const isMember = userRooms.some(room => room.roomId === roomId);

      if (!isMember) {
        if (callback) {
          callback({ success: false, error: 'Not a member of this room' });
        }
        return;
      }

      socket.join(roomId);
      roomManager.addUserToRoom(roomId, socket.user._id);

      // Emit user joined event
      socket.to(roomId).emit('user-joined', {
        userId: socket.user._id,
        name: socket.user.name,
        avatar: socket.user.avatar
      });

      if (callback) {
        callback({ success: true });
      }
    } catch (error) {
      logger.error(`Error joining room: ${error.message}`);
      if (callback) {
        callback({ success: false, error: error.message });
      }
    }
  });

  // Leave room
  socket.on('leave-room', (roomId) => {
    socket.leave(roomId);
    roomManager.removeUserFromRoom(roomId, socket.user._id);

    // Emit user left event
    socket.to(roomId).emit('user-left', {
      userId: socket.user._id,
      name: socket.user.name
    });
  });

  // Send message
  socket.on('send-message', async (data, callback) => {
    try {
      const { roomId, content, messageType = 'text', attachments = [], parentId = null, tags = [] } = data;

      // Check if user is member of the room
      const userRooms = await roomManager.getUserRooms(socket.user._id);
      const isMember = userRooms.some(room => room.roomId === roomId);

      if (!isMember) {
        if (callback) {
          callback({ success: false, error: 'Not a member of this room' });
        }
        return;
      }

      // Save message to database
      const message = await roomManager.saveMessage(
        roomId,
        socket.user,
        content,
        messageType,
        attachments,
        parentId,
        tags
      );

      // Emit message to room
      io.to(roomId).emit('new-message', {
        _id: message._id,
        room: message.room,
        user: message.user,
        content: message.content,
        messageType: message.messageType,
        attachments: message.attachments,
        parentId: message.parentId,
        tags: message.tags,
        createdAt: message.createdAt,
        updatedAt: message.updatedAt
      });

      if (callback) {
        callback({ success: true, messageId: message._id });
      }
    } catch (error) {
      logger.error(`Error sending message: ${error.message}`);
      if (callback) {
        callback({ success: false, error: error.message });
      }
    }
  });

  // Reactions
  socket.on('add-reaction', async (data, callback) => {
    try {
      const { messageId, emoji, roomId } = data;
      const message = await roomManager.addReaction(messageId, socket.user._id, emoji);

      io.to(roomId).emit('reaction-updated', {
        messageId,
        reactions: message.reactions
      });

      if (callback) callback({ success: true });
    } catch (error) {
      logger.error(`Error adding reaction: ${error.message}`);
      if (callback) callback({ success: false, error: error.message });
    }
  });

  socket.on('remove-reaction', async (data, callback) => {
    try {
      const { messageId, emoji, roomId } = data;
      const message = await roomManager.removeReaction(messageId, socket.user._id, emoji);

      io.to(roomId).emit('reaction-updated', {
        messageId,
        reactions: message.reactions
      });

      if (callback) callback({ success: true });
    } catch (error) {
      logger.error(`Error removing reaction: ${error.message}`);
      if (callback) callback({ success: false, error: error.message });
    }
  });

  // Pinning
  socket.on('pin-message', async (data, callback) => {
    try {
      const { messageId, isPinned, roomId } = data;
      await roomManager.togglePin(messageId, isPinned);

      io.to(roomId).emit('message-pinned-updated', {
        messageId,
        isPinned
      });

      if (callback) callback({ success: true });
    } catch (error) {
      logger.error(`Error pinning message: ${error.message}`);
      if (callback) callback({ success: false, error: error.message });
    }
  });

  // Typing indicator
  socket.on('typing', (roomId) => {
    socket.to(roomId).emit('user-typing', {
      userId: socket.user._id,
      name: socket.user.name
    });
  });

  socket.on('stop-typing', (roomId) => {
    socket.to(roomId).emit('user-stop-typing', {
      userId: socket.user._id
    });
  });

  // Get online users in room
  socket.on('get-online-users', (roomId, callback) => {
    try {
      const onlineUsers = roomManager.getOnlineUsersInRoom(roomId);
      if (callback) {
        callback({ success: true, users: onlineUsers });
      }
    } catch (error) {
      logger.error(`Error getting online users: ${error.message}`);
      if (callback) {
        callback({ success: false, error: error.message });
      }
    }
  });

  // Disconnect handling
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.user.name} (${socket.user._id})`);

    // Remove user from active users
    roomManager.removeUser(socket.user._id);

    // Remove user from all rooms and emit user left events
    const rooms = Array.from(socket.rooms);
    rooms.forEach(roomId => {
      if (roomId !== socket.id) { // socket.id is also in rooms
        roomManager.removeUserFromRoom(roomId, socket.user._id);
        socket.to(roomId).emit('user-left', {
          userId: socket.user._id,
          name: socket.user.name
        });
      }
    });
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Something went wrong!'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Connect to MongoDB
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(env.MONGODB_URI);
    logger.info(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    logger.error(`Error connecting to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

// Schedule daily standup summary at 10 AM
cron.schedule('0 10 * * *', async () => {
  try {
    // Call main backend to generate standup summary
    const res = await axios.post(
      process.env.MAIN_API_URL + '/api/standup',
      {},
      {
        headers: {
          'Authorization': `Bearer ${process.env.STANDUP_SYSTEM_TOKEN || ''}`,
          'Content-Type': 'application/json'
        }
      }
    );
    const summary = res.data.summary || 'No summary generated.';
    // Emit to general room as a system message
    io.to('general').emit('new-message', {
      _id: 'standup-' + Date.now(),
      room: 'general',
      user: { name: 'Standup Bot', id: 'system', avatar: null },
      content: summary,
      messageType: 'text',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isSystem: true
    });
    logger.info('[Standup] Daily summary emitted to general room.');
  } catch (error) {
    logger.error(`[Standup] Failed to emit daily summary: ${error.message}`);
  }
});

// Start server
const PORT = process.env.PORT || 5001;

const startServer = async () => {
  await connectDB();
  server.listen(env.PORT, () => {
    logger.info(`Chat Server running on port ${env.PORT}`);
    logger.info(`Environment: ${env.NODE_ENV}`);
    logger.info(`CORS Origin: ${env.CORS_ORIGIN}`);
  });
};

process.on('unhandledRejection', (err) => {
  logger.error('UNHANDLED REJECTION! 💥 Shutting down...');
  logger.error(err);
  server.close(() => {
    process.exit(1);
  });
});

process.on('uncaughtException', (err) => {
  logger.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
  logger.error(err);
  process.exit(1);
});

startServer();