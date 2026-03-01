const mongoose = require('mongoose');

const standupSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Please provide a user'],
    index: true
  },
  yesterday: {
    type: String,
    required: [true, 'Please provide what you did yesterday'],
    trim: true,
    maxlength: [1000, 'Yesterday field cannot be more than 1000 characters']
  },
  today: {
    type: String,
    required: [true, 'Please provide what you will do today'],
    trim: true,
    maxlength: [1000, 'Today field cannot be more than 1000 characters']
  },
  blockers: {
    type: String,
    trim: true,
    maxlength: [500, 'Blockers field cannot be more than 500 characters'],
    default: ''
  },
  date: {
    type: Date,
    default: Date.now,
    index: true
  }
}, {
  timestamps: true
});

// Index for better query performance
standupSchema.index({ user: 1, date: -1 });
standupSchema.index({ date: -1 });

// Prevent duplicate standups for the same user on the same day
standupSchema.index({ user: 1, date: 1 }, { unique: false });

// Virtual to get formatted date
standupSchema.virtual('formattedDate').get(function() {
  return this.date.toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
});

// Ensure virtual fields are serialized
standupSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Standup', standupSchema);

