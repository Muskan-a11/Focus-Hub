const mongoose = require('mongoose');

const pomodoroSessionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  startTime: {
    type: Date,
    required: true
  },
  endTime: {
    type: Date,
    required: true
  },
  duration: {
    type: Number, // in seconds
    required: true
  },
  mode: {
    type: String,
    enum: ['pomodoro', 'deep'],
    default: 'pomodoro'
  },
  subject: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120
  },
  completed: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for better query performance
pomodoroSessionSchema.index({ user: 1, startTime: -1 });
pomodoroSessionSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('PomodoroSession', pomodoroSessionSchema); 