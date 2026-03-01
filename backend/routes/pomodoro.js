const express = require('express');
const { body, validationResult } = require('express-validator');
const PomodoroSession = require('../models/PomodoroSession');
const { protect } = require('../middleware/auth');
const socket = require('../socket');

const router = express.Router();

// Apply auth middleware to all routes
router.use(protect);

// @desc    Create new pomodoro session
// @route   POST /api/pomodoro-sessions
// @access  Private
router.post('/', [
  body('startTime')
    .isISO8601()
    .withMessage('Start time must be a valid ISO date'),
  body('endTime')
    .isISO8601()
    .withMessage('End time must be a valid ISO date'),
  body('duration')
    .isInt({ min: 1 })
    .withMessage('Duration must be a positive integer'),
  body('mode')
    .isIn(['pomodoro', 'deep'])
    .withMessage('Mode must be either pomodoro or deep'),
  body('subject')
    .isString()
    .trim()
    .isLength({ min: 1 })
    .withMessage('Subject is required')
], async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const sessionData = {
      ...req.body,
      user: req.user._id
    };

    const session = await PomodoroSession.create(sessionData);

    // Emit real-time event
    try {
      socket.getIO().to(req.user._id.toString()).emit('session:completed', session);
    } catch (e) { console.error('Socket emit failed', e); }

    res.status(201).json({
      success: true,
      data: session
    });
  } catch (error) {
    console.error('Create pomodoro session error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get all pomodoro sessions for current user
// @route   GET /api/pomodoro-sessions
// @access  Private
router.get('/', async (req, res) => {
  try {
    const { limit = 10, page = 1, subject } = req.query;
    const skip = (page - 1) * limit;

    const query = { user: req.user._id };
    if (subject) {
      query.subject = subject;
    }

    const sessions = await PomodoroSession.find(query)
      .sort({ startTime: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    const total = await PomodoroSession.countDocuments(query);

    res.json({
      success: true,
      count: sessions.length,
      total,
      data: sessions,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get pomodoro sessions error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get pomodoro session statistics for current user
// @route   GET /api/pomodoro-sessions/stats
// @access  Private
router.get('/stats', async (req, res) => {
  try {
    const { period = '7d' } = req.query;

    let startDate = new Date();
    switch (period) {
      case '1d':
        startDate.setDate(startDate.getDate() - 1);
        break;
      case '7d':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(startDate.getDate() - 30);
        break;
      case 'all':
        startDate = new Date(0);
        break;
      default:
        startDate.setDate(startDate.getDate() - 7);
    }

    const stats = await PomodoroSession.aggregate([
      {
        $match: {
          user: req.user._id,
          startTime: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: null,
          totalSessions: { $sum: 1 },
          totalDuration: { $sum: '$duration' },
          averageDuration: { $avg: '$duration' }
        }
      }
    ]);

    const subjectTotals = await PomodoroSession.aggregate([
      {
        $match: {
          user: req.user._id,
          startTime: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: '$subject',
          totalDuration: { $sum: '$duration' },
          sessions: { $sum: 1 }
        }
      },
      {
        $project: {
          _id: 0,
          subject: '$_id',
          totalDuration: 1,
          sessions: 1,
          totalHours: { $round: [{ $divide: ['$totalDuration', 3600] }, 2] }
        }
      },
      { $sort: { totalDuration: -1 } }
    ]);

    const result = stats[0] || {
      totalSessions: 0,
      totalDuration: 0,
      averageDuration: 0
    };

    res.json({
      success: true,
      data: {
        ...result,
        totalHours: Math.round((result.totalDuration / 3600) * 100) / 100,
        averageMinutes: Math.round(result.averageDuration / 60),
        subjectTotals
      }
    });
  } catch (error) {
    console.error('Get pomodoro stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get extended analytics (heatmap, hourly distribution)
// @route   GET /api/pomodoro-sessions/analytics
// @access  Private
router.get('/analytics', async (req, res) => {
  try {
    const { period = '365d' } = req.query;

    let startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(period));

    // heatmap data: count per day
    const heatmapData = await PomodoroSession.aggregate([
      {
        $match: {
          user: req.user._id,
          startTime: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$startTime" } },
          count: { $sum: 1 },
          duration: { $sum: "$duration" } // in seconds
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // hourly distribution: count per hour of day (0-23)
    const hourlyData = await PomodoroSession.aggregate([
      {
        $match: {
          user: req.user._id,
          startTime: { $gte: new Date(new Date().setFullYear(new Date().getFullYear() - 1)) } // Last 1 year for hourly trends
        }
      },
      {
        // Extract hour from startTime. Note: MongoDB stores in UTC.
        // If we want local time, we might need timezone offset from client, 
        // but for now we'll stick to UTC or assume server time overlap isn't huge issue for MVP.
        // A robust solution would allow passing a timezone.
        $project: {
          hour: { $hour: "$startTime" },
          duration: 1
        }
      },
      {
        $group: {
          _id: "$hour",
          count: { $sum: 1 },
          totalDuration: { $sum: "$duration" }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      success: true,
      data: {
        heatmap: heatmapData.map(d => ({ date: d._id, count: d.count, duration: d.duration })),
        hourly: hourlyData.map(d => ({ hour: d._id, count: d.count, duration: d.totalDuration }))
      }
    });

  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});


// @desc    Get AI-based session recommendations
// @route   GET /api/pomodoro-sessions/recommendations
// @access  Private
router.get('/recommendations', async (req, res) => {
  try {
    // Simple heuristic-based recommendation for now
    // In a real app, this could call OpenAI or analysis historical patterns deeply
    const recentSessions = await PomodoroSession.find({ user: req.user._id })
      .sort({ startTime: -1 })
      .limit(5);

    let recommendation = {
      duration: 25 * 60,
      mode: 'pomodoro',
      message: "Let's start with a classic Pomodoro session."
    };

    if (recentSessions.length > 0) {
      const avgDuration = recentSessions.reduce((acc, curr) => acc + curr.duration, 0) / recentSessions.length;
      if (avgDuration > 45 * 60) {
        recommendation = {
          duration: 50 * 60,
          mode: 'deep',
          message: "You've been handling long sessions well. Try a Deep Focus block!"
        };
      } else {
        recommendation = {
          duration: 25 * 60,
          mode: 'pomodoro',
          message: "Consistent short bursts are working for you. Keep it up!"
        };
      }
    }

    res.json({ success: true, data: recommendation });
  } catch (error) {
    console.error('Recommendation Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// @desc    Export sessions to CSV
// @route   GET /api/pomodoro-sessions/export
// @access  Private
router.get('/export', async (req, res) => {
  try {
    const sessions = await PomodoroSession.find({ user: req.user._id }).sort({ startTime: -1 });

    let csv = 'Subject,Mode,Duration(min),Date\n';
    sessions.forEach(s => {
      csv += `"${s.subject}","${s.mode}",${Math.round(s.duration / 60)},"${s.startTime.toISOString()}"\n`;
    });

    res.header('Content-Type', 'text/csv');
    res.attachment('focus-sessions.csv');
    res.send(csv);
  } catch (error) {
    console.error('Export Error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router; 