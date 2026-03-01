const mongoose = require('mongoose');

const flashcardSchema = new mongoose.Schema({
    front: {
        type: String,
        required: [true, 'Please add front content'],
        trim: true,
        maxlength: [500, 'Front content cannot be more than 500 characters']
    },
    back: {
        type: String,
        required: [true, 'Please add back content'],
        trim: true,
        maxlength: [500, 'Back content cannot be more than 500 characters']
    },
    subject: {
        type: mongoose.Schema.ObjectId,
        ref: 'Subject',
        required: [true, 'Please add a subject']
    },
    user: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        required: true
    },
    tags: {
        type: [String],
        default: []
    },
    metadata: {
        source: String, // e.g., 'manual', 'ai', 'note'
        aiGenerated: { type: Boolean, default: false }
    },
    // Spaced Repetition Fields (SM-2 Algorithm)
    // Number of successful repetitions in a row
    repetitions: {
        type: Number,
        default: 0
    },
    // Easiness factor (starts at 2.5)
    easeFactor: {
        type: Number,
        default: 2.5
    },
    // Days until next review
    interval: {
        type: Number,
        default: 0
    },
    // The actual date for the next review
    nextReviewDate: {
        type: Date,
        default: Date.now,
        index: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Compound index for querying due cards by user
flashcardSchema.index({ user: 1, nextReviewDate: 1 });

module.exports = mongoose.model('Flashcard', flashcardSchema);
