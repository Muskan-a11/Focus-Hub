const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const http = require('http');

const jwt = require('jsonwebtoken');
require('dotenv').config();
require('express-async-errors'); // Patch async routes
const env = require('./config/env'); // Validate env vars immediately
const logger = require('./config/logger'); // Structured logger
const socket = require('./socket');


const authRoutes = require('./routes/auth');
const taskRoutes = require('./routes/tasks');
const pomodoroRoutes = require('./routes/pomodoro');
const standupRoutes = require('./routes/standup');
const chatRoutes = require('./routes/chat');
const commentRoutes = require('./routes/comments');
const subjectRoutes = require('./routes/subjects');
const noteRoutes = require('./routes/notes');
const flashcardRoutes = require('./routes/flashcards');
const aiRoutes = require('./routes/ai');
const eventRoutes = require('./routes/events');
const { errorHandler } = require('./middleware/errorHandler');

const app = express();
const server = http.createServer(app);


// Middleware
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
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: { message: 'Too many requests from this IP, please try again later' }
});

const authLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 50,
  message: { message: 'Too many login attempts, please try again later' }
});

// Apply global rate limiter
app.use(globalLimiter);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));



// Routes
app.use('/api/auth/login', authLimiter); // Apply stricter limit to login
app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/pomodoro-sessions', pomodoroRoutes);
app.use('/api/standup', standupRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/flashcards', flashcardRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/events', eventRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'FocusHub API is running' });
});

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Connect to MongoDB
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    logger.info(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    logger.error(`Error connecting to MongoDB: ${error.message}`);
    process.exit(1);
  }
};

// Start server
// Start server
// const PORT = process.env.PORT || 5000; // Handled by env.js

const startServer = async () => {
  await connectDB();
  await connectDB();
  const io = socket.init(server, corsOrigins);
  server.listen(env.PORT, () => {
    logger.info(`Server running on port ${env.PORT}`);
    logger.info(`Environment: ${env.NODE_ENV}`);

  });
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  logger.error('UNHANDLED REJECTION! 💥 Shutting down...');
  logger.error(err);
  // Close server & exit process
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