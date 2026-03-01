const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please add a subject name'],
    trim: true,
    maxlength: [50, 'Name can not be more than 50 characters']
  },
  color: {
    type: String,
    default: '#000000',
    match: [/^#([0-9a-f]{3}){1,2}$/i, 'Please add a valid hex color']
  },
  user: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true
  },
  examDate: {
    type: Date
  },
  chapters: [{
    title: { type: String, required: true },
    topics: [{
      title: { type: String, required: true },
      completed: { type: Boolean, default: false }
    }]
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Prevent duplicate subjects for the same user
subjectSchema.index({ user: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Subject', subjectSchema);
