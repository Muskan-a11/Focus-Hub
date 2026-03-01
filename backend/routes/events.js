const express = require('express');
const { protect } = require('../middleware/auth');
const Event = require('../models/Event');
const socket = require('../socket');

const router = express.Router();

// Apply auth middleware
router.use(protect);

// @desc    Get all events
// @route   GET /api/events
// @access  Private
router.get('/', async (req, res) => {
    try {
        const events = await Event.find({ user: req.user._id }).sort({ start: 1 });
        res.json({
            success: true,
            count: events.length,
            data: events
        });
    } catch (error) {
        console.error('Get events error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @desc    Create event
// @route   POST /api/events
// @access  Private
router.post('/', async (req, res) => {
    try {
        req.body.user = req.user._id;
        const event = await Event.create(req.body);

        // Emit socket event
        try {
            const io = socket.getIO();
            io.to(req.user._id.toString()).emit('event:create', event);
        } catch (err) {
            console.error('Socket emit error:', err);
        }

        res.status(201).json({
            success: true,
            data: event
        });
    } catch (error) {
        console.error('Create event error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @desc    Update event
// @route   PUT /api/events/:id
// @access  Private
router.put('/:id', async (req, res) => {
    try {
        let event = await Event.findOne({ _id: req.params.id, user: req.user._id });
        if (!event) {
            return res.status(404).json({ success: false, message: 'Event not found' });
        }

        event = await Event.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        });

        // Emit socket event
        try {
            const io = socket.getIO();
            io.to(req.user._id.toString()).emit('event:update', event);
        } catch (err) {
            console.error('Socket emit error:', err);
        }

        res.json({ success: true, data: event });
    } catch (error) {
        console.error('Update event error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// @desc    Delete event
// @route   DELETE /api/events/:id
// @access  Private
router.delete('/:id', async (req, res) => {
    try {
        const event = await Event.findOne({ _id: req.params.id, user: req.user._id });
        if (!event) {
            return res.status(404).json({ success: false, message: 'Event not found' });
        }

        await event.deleteOne();

        // Emit socket event
        try {
            const io = socket.getIO();
            io.to(req.user._id.toString()).emit('event:delete', req.params.id);
        } catch (err) {
            console.error('Socket emit error:', err);
        }

        res.json({ success: true, data: {} });
    } catch (error) {
        console.error('Delete event error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
