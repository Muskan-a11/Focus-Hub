const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  room: {
    type: String,
    required: true,
    index: true
  },
  user: {
    id: {
      type: String,
      required: true
    },
    name: {
      type: String,
      required: true
    },
    avatar: {
      type: String,
      default: null
    }
  },
  content: {
    type: String,
    required: true,
    maxlength: [1000, 'Message cannot be more than 1000 characters']
  },
  messageType: {
    type: String,
    enum: ['text', 'image', 'file'],
    default: 'text'
  },
  attachments: [{
    type: String,
    url: String,
    name: String,
    size: Number
  }],
  editedAt: {
    type: Date
  },
  parentId: {
    type: String,
    default: null,
    index: true
  },
  reactions: [{
    emoji: String,
    users: [String] // Array of user IDs
  }],
  isPinned: {
    type: Boolean,
    default: false,
    index: true
  },
  tags: [String],
  attachments: [{
    type: { type: String, enum: ['image', 'file', 'link'] },
    url: String,
    name: String,
    size: Number,
    linkType: { type: String, enum: ['note', 'flashcard', 'task', 'none'], default: 'none' },
    linkId: String
  }]
}, {
  timestamps: true
});

// Indexes for better query performance
messageSchema.index({ room: 1, createdAt: -1 });
messageSchema.index({ 'user.id': 1, createdAt: -1 });

module.exports = mongoose.model('Message', messageSchema); 