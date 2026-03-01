const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Please add a title'],
        trim: true,
        maxlength: [100, 'Title cannot be more than 100 characters']
    },
    start: {
        type: Date,
        required: [true, 'Please add a start date']
    },
    end: {
        type: Date,
        required: [true, 'Please add an end date']
    },
    allDay: {
        type: Boolean,
        default: true
    },
    type: {
        type: String,
        enum: ['event', 'study_session', 'personal'],
        default: 'personal' // 'task' and 'exam' are handled virtually, this is for custom events
    },
    description: {
        type: String,
        maxlength: [500, 'Description cannot be more than 500 characters']
    },
    color: {
        type: String,
        default: '#3B82F6' // Blue default
    },
    user: {
        type: mongoose.Schema.ObjectId,
        ref: 'User',
        required: true
    },
    room: {
        type: mongoose.Schema.ObjectId,
        ref: 'Room'
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Event', eventSchema);
