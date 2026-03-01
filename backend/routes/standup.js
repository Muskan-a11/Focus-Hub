const express = require('express');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { standupSchema } = require('../schemas/standupSchemas');
const Standup = require('../models/Standup');
const Task = require('../models/Task');
const axios = require('axios');

const router = express.Router();

// Apply auth middleware to all routes
router.use(protect);

// @desc    Get all standup entries
// @route   GET /api/standup
// @access  Private
router.get('/', async (req, res) => {
  try {
    const { date, user, limit = 50 } = req.query;

    // Build filter object
    const filter = {};

    // If date is provided, filter by date (same day)
    if (date) {
      const filterDate = new Date(date);
      const startOfDay = new Date(filterDate.setHours(0, 0, 0, 0));
      const endOfDay = new Date(filterDate.setHours(23, 59, 59, 999));
      filter.date = { $gte: startOfDay, $lte: endOfDay };
    }

    // If user is provided, filter by user (admin can see all, users see their own)
    if (user && req.user.role === 'admin') {
      filter.user = user;
    } else {
      // Regular users can only see their own standups and team standups
      // For now, show all standups (can be restricted later)
      filter.user = req.user._id;
    }

    const standups = await Standup.find(filter)
      .populate('user', 'name email')
      .sort({ date: -1, createdAt: -1 })
      .limit(parseInt(limit));

    res.json({
      success: true,
      count: standups.length,
      data: standups
    });
  } catch (error) {
    console.error('Get standups error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get single standup entry
// @route   GET /api/standup/:id
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    const standup = await Standup.findOne({
      _id: req.params.id,
      user: req.user._id
    }).populate('user', 'name email');

    if (!standup) {
      return res.status(404).json({
        success: false,
        message: 'Standup entry not found'
      });
    }

    res.json({
      success: true,
      data: standup
    });
  } catch (error) {
    console.error('Get standup error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Create new standup entry
// @route   POST /api/standup
// @access  Private
router.post('/', validate(standupSchema), async (req, res) => {
  try {
    const { yesterday, today, blockers, date } = req.body;

    // Check if user already has a standup for today
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const existingStandup = await Standup.findOne({
      user: req.user._id,
      date: { $gte: todayStart, $lte: todayEnd }
    });

    if (existingStandup) {
      return res.status(400).json({
        success: false,
        message: 'You have already submitted a standup for today. Update the existing entry instead.'
      });
    }

    const standupData = {
      user: req.user._id,
      yesterday,
      today,
      blockers: blockers || '',
      date: date ? new Date(date) : new Date()
    };

    const standup = await Standup.create(standupData);
    await standup.populate('user', 'name email');

    res.status(201).json({
      success: true,
      data: standup
    });
  } catch (error) {
    console.error('Create standup error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Update standup entry
// @route   PUT /api/standup/:id
// @access  Private
router.put('/:id', validate(standupSchema), async (req, res) => {
  try {
    const { yesterday, today, blockers } = req.body;

    let standup = await Standup.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!standup) {
      return res.status(404).json({
        success: false,
        message: 'Standup entry not found'
      });
    }

    // Update fields
    standup.yesterday = yesterday;
    standup.today = today;
    standup.blockers = blockers || '';

    await standup.save();
    await standup.populate('user', 'name email');

    res.json({
      success: true,
      data: standup
    });
  } catch (error) {
    console.error('Update standup error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Delete standup entry
// @route   DELETE /api/standup/:id
// @access  Private
router.delete('/:id', async (req, res) => {
  try {
    const standup = await Standup.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id
    });

    if (!standup) {
      return res.status(404).json({
        success: false,
        message: 'Standup entry not found'
      });
    }

    res.json({
      success: true,
      data: {}
    });
  } catch (error) {
    console.error('Delete standup error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Generate AI summary from standups
// @route   POST /api/standup/summary
// @access  Private
router.post('/summary', async (req, res) => {
  try {
    // Get yesterday's date range
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59);

    // Get standups from yesterday
    const standups = await Standup.find({
      date: { $gte: start, $lte: end }
    }).populate('user', 'name email');

    // Also get completed tasks from yesterday
    const completedTasks = await Task.aggregate([
      {
        $match: {
          status: 'completed',
          updatedAt: { $gte: start, $lte: end }
        }
      },
      {
        $group: {
          _id: '$assignedUser',
          tasks: { $push: '$title' }
        }
      }
    ]);

    // Format for OpenAI prompt
    let prompt = 'Daily Standup Summary for ' + start.toDateString() + '\n\n';

    if (standups.length > 0) {
      prompt += 'Standup Entries:\n';
      standups.forEach(standup => {
        prompt += `\n${standup.user.name}:\n`;
        prompt += `Yesterday: ${standup.yesterday}\n`;
        prompt += `Today: ${standup.today}\n`;
        if (standup.blockers) {
          prompt += `Blockers: ${standup.blockers}\n`;
        }
      });
    }

    if (completedTasks.length > 0) {
      prompt += '\n\nCompleted Tasks:\n';
      completedTasks.forEach(user => {
        prompt += `\nUser ${user._id}:\n`;
        user.tasks.forEach(task => {
          prompt += `- ${task}\n`;
        });
      });
    }

    prompt += '\n\nWrite a concise summary of the team\'s accomplishments and plans.';

    const env = require('../config/env');

    // Call Gemini API (only if API key is configured)
    if (env.GEMINI_API_KEY) {
      try {
        const response = await axios.post(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
          {
            contents: [{
              parts: [{
                text: `You are a helpful assistant that summarizes daily standup reports. Please summarize the following:\n\n${prompt}`
              }]
            }]
          }
        );

        const summary = response.data.candidates[0].content.parts[0].text || 'No summary generated.';
        res.json({ success: true, summary });
      } catch (geminiError) {
        console.error('Gemini API error:', geminiError.response?.data || geminiError.message);
        res.json({
          success: true,
          summary: 'AI summary unavailable. Please check Gemini API configuration.'
        });
      }
    } else {
      // Return a basic summary if Gemini is not configured
      let basicSummary = `Daily Standup Summary for ${start.toDateString()}\n\n`;
      if (standups.length > 0) {
        basicSummary += `${standups.length} team member(s) submitted standups.\n`;
      }
      if (completedTasks.length > 0) {
        basicSummary += `Multiple tasks were completed yesterday.\n`;
      }
      basicSummary += '\nFor detailed AI summaries, please configure GEMINI_API_KEY in your environment variables.';

      res.json({ success: true, summary: basicSummary });
    }
  } catch (error) {
    console.error('Standup summary error:', error.response?.data || error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to generate standup summary.'
    });
  }
});

module.exports = router;