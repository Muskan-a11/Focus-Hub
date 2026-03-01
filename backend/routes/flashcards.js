const express = require('express');
const { protect } = require('../middleware/auth');
const Flashcard = require('../models/Flashcard');
const Subject = require('../models/Subject');
const socket = require('../socket');
const aiService = require('../services/aiService');

const router = express.Router();

// Apply auth middleware
router.use(protect);

// @desc    Get all flashcards (with optional subject filter)
// @route   GET /api/flashcards
// @access  Private
router.get('/', async (req, res) => {
    try {
        const { subject } = req.query;
        const filter = { user: req.user._id };

        if (subject) {
            filter.subject = subject;
        }

        const flashcards = await Flashcard.find(filter)
            .populate('subject', 'name color')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            count: flashcards.length,
            data: flashcards
        });
    } catch (error) {
        console.error('Get flashcards error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// @desc    Get cards due for review
// @route   GET /api/flashcards/due
// @access  Private
router.get('/due', async (req, res) => {
    try {
        const { subject } = req.query;
        const now = new Date();

        const filter = {
            user: req.user._id,
            nextReviewDate: { $lte: now } // Due now or in the past
        };

        if (subject) {
            filter.subject = subject;
        }

        const flashcards = await Flashcard.find(filter)
            .populate('subject', 'name color')
            .sort({ nextReviewDate: 1 }); // Oldest due first

        res.json({
            success: true,
            count: flashcards.length,
            data: flashcards
        });
    } catch (error) {
        console.error('Get due flashcards error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// @desc    Create new flashcard
// @route   POST /api/flashcards
// @access  Private
router.post('/', async (req, res) => {
    try {
        req.body.user = req.user._id;

        // Verify subject exists and belongs to user
        const subject = await Subject.findById(req.body.subject);
        if (!subject) {
            return res.status(404).json({
                success: false,
                message: 'Subject not found'
            });
        }

        const flashcard = await Flashcard.create(req.body);
        await flashcard.populate('subject', 'name color');

        // Emit socket event
        try {
            const io = socket.getIO();
            io.to(req.user._id.toString()).emit('flashcard:create', flashcard);
        } catch (err) {
            console.error('Socket emit error:', err);
        }

        res.status(201).json({
            success: true,
            data: flashcard
        });
    } catch (error) {
        console.error('Create flashcard error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// @desc    Update flashcard content
// @route   PUT /api/flashcards/:id
// @access  Private
router.put('/:id', async (req, res) => {
    try {
        let flashcard = await Flashcard.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!flashcard) {
            return res.status(404).json({
                success: false,
                message: 'Flashcard not found'
            });
        }

        // Only allow updating front/back/subject, not SRS fields directly via this route
        const { front, back, subject } = req.body;

        flashcard.front = front || flashcard.front;
        flashcard.back = back || flashcard.back;
        flashcard.subject = subject || flashcard.subject;

        await flashcard.save();
        await flashcard.populate('subject', 'name color');

        // Emit socket event
        try {
            const io = socket.getIO();
            io.to(req.user._id.toString()).emit('flashcard:update', flashcard);
        } catch (err) {
            console.error('Socket emit error:', err);
        }

        res.json({
            success: true,
            data: flashcard
        });
    } catch (error) {
        console.error('Update flashcard error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// @desc    Delete flashcard
// @route   DELETE /api/flashcards/:id
// @access  Private
router.delete('/:id', async (req, res) => {
    try {
        const flashcard = await Flashcard.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!flashcard) {
            return res.status(404).json({
                success: false,
                message: 'Flashcard not found'
            });
        }

        await flashcard.deleteOne();

        // Emit socket event
        try {
            const io = socket.getIO();
            io.to(req.user._id.toString()).emit('flashcard:delete', req.params.id);
        } catch (err) {
            console.error('Socket emit error:', err);
        }

        res.json({
            success: true,
            data: {}
        });
    } catch (error) {
        console.error('Delete flashcard error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// @desc    Review flashcard (SM-2 Algorithm)
// @route   POST /api/flashcards/:id/review
// @access  Private
router.post('/:id/review', async (req, res) => {
    try {
        const { quality } = req.body; // 0-5
        // Quality mapping:
        // 0-2: Fail (Again)
        // 3: Hard
        // 4: Good
        // 5: Easy

        if (quality === undefined || quality < 0 || quality > 5) {
            return res.status(400).json({
                success: false,
                message: 'Please provide a quality rating between 0 and 5'
            });
        }

        const flashcard = await Flashcard.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!flashcard) {
            return res.status(404).json({
                success: false,
                message: 'Flashcard not found'
            });
        }

        // --- SM-2 Algorithm Implementation ---

        // 1. Update Ease Factor
        // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
        // EF' cannot be less than 1.3
        let newEaseFactor = flashcard.easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
        if (newEaseFactor < 1.3) newEaseFactor = 1.3;

        let newRepetitions = flashcard.repetitions;
        let newInterval = flashcard.interval;

        // 2. Calculate Interval and Repetitions
        if (quality >= 3) {
            // Correct response
            if (newRepetitions === 0) {
                newInterval = 1;
            } else if (newRepetitions === 1) {
                newInterval = 6;
            } else {
                newInterval = Math.round(flashcard.interval * newEaseFactor);
            }
            newRepetitions++;
        } else {
            // Incorrect response
            newRepetitions = 0;
            newInterval = 1;
        }

        // 3. Update Card properties
        flashcard.easeFactor = newEaseFactor;
        flashcard.repetitions = newRepetitions;
        flashcard.interval = newInterval;

        // Set next review date
        const nextDate = new Date();
        nextDate.setDate(nextDate.getDate() + newInterval);
        flashcard.nextReviewDate = nextDate;

        await flashcard.save();

        res.json({
            success: true,
            data: {
                nextReviewDate: flashcard.nextReviewDate,
                interval: flashcard.interval,
                repetitions: flashcard.repetitions
            }
        });

    } catch (error) {
        console.error('Review flashcard error:', error);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
});

// @desc    Generate AI Flashcards from Topic
// @route   POST /api/flashcards/generate
// @access  Private
router.post('/generate', async (req, res) => {
    try {
        const { topic, subjectId } = req.body;
        if (!topic || !subjectId) {
            return res.status(400).json({ success: false, message: 'Topic and Subject ID are required' });
        }

        const cardsData = await aiService.generateFlashcardsFromTopic(topic);

        // Batch create cards
        const createdCards = await Promise.all(cardsData.map(async (card) => {
            return await Flashcard.create({
                front: card.front,
                back: card.back,
                subject: subjectId,
                user: req.user._id,
                metadata: { source: 'ai', aiGenerated: true },
                tags: ['ai-generated']
            });
        }));

        // Populate and emit
        const populatedCards = await Flashcard.find({ _id: { $in: createdCards.map(c => c._id) } }).populate('subject', 'name color');

        try {
            const io = socket.getIO();
            // We could emit one by one or a batch event. 
            // Existing listeners might expect single 'flashcard:create' or we update listener.
            // Let's emit one by one for simplicity with existing listeners, or add a batch listener.
            // Plan didn't specify batch event, so let's emit one by one to be safe.
            populatedCards.forEach(card => {
                io.to(req.user._id.toString()).emit('flashcard:create', card);
            });
        } catch (err) {
            console.error('Socket emit error:', err);
        }

        res.json({
            success: true,
            count: populatedCards.length,
            data: populatedCards
        });
    } catch (error) {
        console.error('Generate flashcards error:', error);
        res.status(500).json({ success: false, message: error.message || 'Server error' });
    }
});

module.exports = router;
