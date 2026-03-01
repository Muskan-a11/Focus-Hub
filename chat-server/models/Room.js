const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
  roomId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    maxlength: [100, 'Room name cannot be more than 100 characters']
  },
  description: {
    type: String,
    maxlength: [500, 'Description cannot be more than 500 characters']
  },
  members: [{
    userId: {
      type: String,
      required: true
    },
    name: {
      type: String,
      required: true
    },
    avatar: String,
    role: {
      type: String,
      enum: ['admin', 'member'],
      default: 'member'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    }
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  lastMessage: {
    content: String,
    timestamp: Date,
    userId: String
  }
}, {
  timestamps: true
});

// Indexes for better query performance
roomSchema.index({ roomId: 1 });
roomSchema.index({ 'members.userId': 1 });
roomSchema.index({ isActive: 1, updatedAt: -1 });

module.exports = mongoose.model('Room', roomSchema); 