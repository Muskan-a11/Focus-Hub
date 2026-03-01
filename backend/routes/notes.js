const express = require('express');
const { protect } = require('../middleware/auth');
const Note = require('../models/Note');
const aiService = require('../services/aiService');
const socket = require('../socket'); // Import socket service

const router = express.Router();


// Apply auth middleware to all routes
router.use(protect);

// @desc    Get all notes
// @route   GET /api/notes
// @access  Private
router.get('/', async (req, res) => {
    try {
        const { subject } = req.query;
        const filter = { user: req.user._id };

        if (subject) {
            filter.subject = subject;
        }

        const notes = await Note.find(filter)
            .populate('subject', 'name color')
            .sort({ updatedAt: -1 });

        res.json({
            success: true,
            count: notes.length,
            data: notes
        });
    } catch (error) {
        console.error('Get notes error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// @desc    Get single note
// @route   GET /api/notes/:id
// @access  Private
router.get('/:id', async (req, res) => {
    try {
        const note = await Note.findOne({
            _id: req.params.id,
            user: req.user._id
        }).populate('subject', 'name color');

        if (!note) {
            return res.status(404).json({
                success: false,
                message: 'Note not found'
            });
        }

        res.json({
            success: true,
            data: note
        });
    } catch (error) {
        console.error('Get note error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// @desc    Create new note
// @route   POST /api/notes
// @access  Private
router.post('/', async (req, res) => {
    try {
        req.body.user = req.user._id;

        const note = await Note.create(req.body);
        await note.populate('subject', 'name color');

        res.status(201).json({
            success: true,
            data: note
        });
    } catch (error) {
        console.error('Create note error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// @desc    Update note
// @route   PUT /api/notes/:id
// @access  Private
router.put('/:id', async (req, res) => {
    try {
        let note = await Note.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!note) {
            return res.status(404).json({
                success: false,
                message: 'Note not found'
            });
        }

        // Check if content changed significantly to save history
        if (req.body.content && req.body.content !== note.content) {
            // Push current state to history before updating
            if (!note.history) note.history = [];
            note.history.push({
                content: note.content,
                title: note.title,
                updatedAt: new Date(),
                user: req.user._id
            });

            // Keep history limited to last 10 versions
            if (note.history.length > 10) {
                note.history = note.history.slice(note.history.length - 10);
            }
        }

        note = await Note.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        }).populate('subject', 'name color').populate('collaborators', 'name email avatar');

        // Emit real-time update
        try {
            const io = socket.getIO();
            // Emit to the user's room and any collaborators
            io.to(req.user._id.toString()).emit('note:update', note);
            if (note.collaborators && note.collaborators.length > 0) {
                note.collaborators.forEach(collab => {
                    io.to(collab._id.toString()).emit('note:update', note);
                });
            }
        } catch (err) {
            console.error('Socket emit error:', err);
        }

        res.json({
            success: true,
            data: note
        });
    } catch (error) {
        console.error('Update note error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// @desc    Delete note
// @route   DELETE /api/notes/:id
// @access  Private
router.delete('/:id', async (req, res) => {
    try {
        const note = await Note.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!note) {
            return res.status(404).json({
                success: false,
                message: 'Note not found'
            });
        }

        await note.deleteOne();

        res.json({
            success: true,
            data: {}
        });
    } catch (error) {
        console.error('Delete note error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// @desc    Generate AI summary and key points
// @route   POST /api/notes/:id/summarize
// @access  Private
router.post('/:id/summarize', async (req, res) => {
    try {
        const note = await Note.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!note) {
            return res.status(404).json({
                success: false,
                message: 'Note not found'
            });
        }

        // Generate summary and key points in parallel
        const [summary, keyPoints] = await Promise.all([
            aiService.generateSummary(note.content),
            aiService.extractKeyPoints(note.content)
        ]);

        note.aiSummary = summary;
        note.keyPoints = keyPoints;
        await note.save();

        res.json({
            success: true,
            data: {
                aiSummary: summary,
                keyPoints: keyPoints
            }
        });
    } catch (error) {
        console.error('Generate summary error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Server error'
        });
    }
});

// @desc    Generate AI Flashcards
// @route   POST /api/notes/:id/flashcards
// @access  Private
router.post('/:id/flashcards', async (req, res) => {
    try {
        const note = await Note.findOne({ _id: req.params.id, user: req.user._id });
        if (!note) return res.status(404).json({ success: false, message: 'Note not found' });

        const flashcards = await aiService.generateFlashcards(note.content);

        // Optionally save these to a Flashcard set? For now just return them
        res.json({
            success: true,
            data: flashcards
        });
    } catch (error) {
        console.error('Generate flashcards error:', error);
        res.status(500).json({ success: false, message: error.message || 'Server error' });
    }
});

// @desc    Suggest Tags
// @route   POST /api/notes/:id/tags
// @access  Private
router.post('/:id/tags', async (req, res) => {
    try {
        const note = await Note.findOne({ _id: req.params.id, user: req.user._id });
        if (!note) return res.status(404).json({ success: false, message: 'Note not found' });

        const tags = await aiService.suggestTags(note.content);

        // Update note with suggested tags (append them)
        const newTags = [...new Set([...note.tags, ...tags])];
        note.tags = newTags;
        await note.save();

        res.json({
            success: true,
            data: note.tags
        });
    } catch (error) {
        console.error('Suggest tags error:', error);
        res.status(500).json({ success: false, message: error.message || 'Server error' });
    }
});

// @desc    Add Collaborator
// @route   POST /api/notes/:id/share
// @access  Private
router.post('/:id/share', async (req, res) => {
    try {
        const { userId } = req.body;
        const note = await Note.findOne({ _id: req.params.id, user: req.user._id });

        if (!note) return res.status(404).json({ success: false, message: 'Note not found' });

        if (!note.collaborators.includes(userId)) {
            note.collaborators.push(userId);
            await note.save();
        }

        const populatedNote = await note.populate('collaborators', 'name email avatar');

        res.json({
            success: true,
            data: populatedNote
        });
    } catch (error) {
        console.error('Share note error:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
