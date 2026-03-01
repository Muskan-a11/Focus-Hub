const express = require('express');
const { protect } = require('../middleware/auth');
const Subject = require('../models/Subject');
const socket = require('../socket');
const aiService = require('../services/aiService');

const router = express.Router();

// Apply auth middleware to all routes
router.use(protect);

// @desc    Get all subjects for user
// @route   GET /api/subjects
// @access  Private
router.get('/', async (req, res) => {
    try {
        const subjects = await Subject.find({ user: req.user._id }).sort({ createdAt: -1 });

        res.json({
            success: true,
            count: subjects.length,
            data: subjects
        });
    } catch (error) {
        console.error('Get subjects error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// @desc    Create new subject
// @route   POST /api/subjects
// @access  Private
router.post('/', async (req, res) => {
    try {
        req.body.user = req.user._id;

        const subject = await Subject.create(req.body);

        // Emit socket event
        try {
            const io = socket.getIO();
            io.to(req.user._id.toString()).emit('subject:create', subject);
        } catch (err) {
            console.error('Socket emit error:', err);
        }

        res.status(201).json({
            success: true,
            data: subject
        });
    } catch (error) {
        console.error('Create subject error:', error);
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: 'Subject with this name already exists'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// @desc    Update subject
// @route   PUT /api/subjects/:id
// @access  Private
router.put('/:id', async (req, res) => {
    try {
        let subject = await Subject.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!subject) {
            return res.status(404).json({
                success: false,
                message: 'Subject not found'
            });
        }

        // For complex nested updates, we might need to be more careful, 
        // but for now, trusting the frontend to send the full object or using $set is fine.
        // Mongoose findByIdAndUpdate with new:true returns the updated document.

        subject = await Subject.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        });

        // Emit socket event
        try {
            const io = socket.getIO();
            io.to(req.user._id.toString()).emit('subject:update', subject);
        } catch (err) {
            console.error('Socket emit error:', err);
        }

        res.json({
            success: true,
            data: subject
        });
    } catch (error) {
        console.error('Update subject error:', error);
        if (error.code === 11000) {
            return res.status(400).json({
                success: false,
                message: 'Subject with this name already exists'
            });
        }
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// @desc    Delete subject
// @route   DELETE /api/subjects/:id
// @access  Private
router.delete('/:id', async (req, res) => {
    try {
        const subject = await Subject.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!subject) {
            return res.status(404).json({
                success: false,
                message: 'Subject not found'
            });
        }

        await subject.deleteOne();

        // Emit socket event
        try {
            const io = socket.getIO();
            io.to(req.user._id.toString()).emit('subject:delete', req.params.id);
        } catch (err) {
            console.error('Socket emit error:', err);
        }

        res.json({
            success: true,
            data: {}
        });
    } catch (error) {
        console.error('Delete subject error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// @desc    Generate Revision Plan
// @route   POST /api/subjects/:id/plan
// @access  Private
router.post('/:id/plan', async (req, res) => {
    try {
        const subject = await Subject.findOne({ _id: req.params.id, user: req.user._id });
        if (!subject) {
            return res.status(404).json({ success: false, message: 'Subject not found' });
        }

        if (!subject.examDate) {
            return res.status(400).json({ success: false, message: 'Please set an exam date first' });
        }

        const plan = await aiService.createRevisionPlan(subject.name, subject.examDate);

        res.json({
            success: true,
            data: plan
        });
    } catch (error) {
        console.error('Generate plan error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
