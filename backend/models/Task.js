const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please provide a task title'],
    trim: true,
    maxlength: [100, 'Title cannot be more than 100 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot be more than 500 characters']
  },
  status: {
    type: String,
    enum: ['pending', 'completed'],
    default: 'pending'
  },
  priority: {
    type: String,
    enum: ['high', 'medium', 'low'],
    default: 'medium'
  },
  categories: {
    type: [String],
    default: [],
    validate: {
      validator: function (v) {
        return v.length <= 5; // Maximum 5 categories per task
      },
      message: 'A task cannot have more than 5 categories'
    }
  },
  assignedUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  deadline: {
    type: Date
  },
  dependencies: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task'
  }],
  order: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Index for better query performance
taskSchema.index({ assignedUser: 1, status: 1 });
taskSchema.index({ assignedUser: 1, deadline: 1 });
taskSchema.index({ assignedUser: 1, priority: 1 });
taskSchema.index({ assignedUser: 1, categories: 1 });

// Virtual for checking if task is overdue
taskSchema.virtual('isOverdue').get(function () {
  if (!this.deadline || this.status === 'completed') return false;
  return new Date() > this.deadline;
});

// Ensure virtual fields are serialized
taskSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Task', taskSchema);