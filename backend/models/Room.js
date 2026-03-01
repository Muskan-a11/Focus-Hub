const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500,
    default: ''
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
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
  isPrivate: {
    type: Boolean,
    default: false
  },
  resources: [{
    type: {
      type: String,
      enum: ['link', 'note', 'flashcard_deck'],
      required: true
    },
    title: String,
    content: String, // For links or quick notes
    refId: {
      type: mongoose.Schema.Types.ObjectId, // For Notes or FlashcardDecks
      refPath: 'resources.refModel'
    },
    refModel: {
      type: String,
      enum: ['Note', 'FlashcardDeck'],
      default: 'Note'
    },
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  activeSession: {
    startTime: Date,
    duration: Number, // in minutes
    status: {
      type: String,
      enum: ['active', 'paused', 'completed'],
      default: 'completed'
    },
    startedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }
  }
}, {
  timestamps: true
});

// Index for better query performance
roomSchema.index({ isActive: 1, createdAt: -1 });
roomSchema.index({ 'members.user': 1 });

// Method to check if user is member of room
roomSchema.methods.isMember = function (userId) {
  return this.members.some(member => member.user.toString() === userId.toString());
};

// Method to check if user is admin of room
roomSchema.methods.isAdmin = function (userId) {
  return this.members.some(member =>
    member.user.toString() === userId.toString() && member.role === 'admin'
  );
};

module.exports = mongoose.model('Room', roomSchema); 