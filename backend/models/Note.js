const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Please add a note title'],
        trim: true,
        maxlength: [100, 'Title can not be more than 100 characters']
    },
    content: {
        type: String,
        required: [true, 'Please add note content']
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
    collaborators: [{
        type: mongoose.Schema.ObjectId,
        ref: 'User'
    }],
    history: [{
        content: String,
        title: String,
        updatedAt: { type: Date, default: Date.now },
        user: { type: mongoose.Schema.ObjectId, ref: 'User' }
    }],
    isFavorite: {
        type: Boolean,
        default: false
    },
    aiSummary: {
        type: String,
        default: null
    },
    keyPoints: {
        type: [String],
        default: []
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Update the updatedAt timestamp before saving
noteSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('Note', noteSchema);
