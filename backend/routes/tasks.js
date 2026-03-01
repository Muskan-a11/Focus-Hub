const express = require('express');
const { body, validationResult } = require('express-validator');
const Task = require('../models/Task');
const { protect } = require('../middleware/auth');
const socket = require('../socket');

const router = express.Router();

// Apply auth middleware to all routes
router.use(protect);

// @desc    Get all tasks for current user
// @route   GET /api/tasks
// @access  Private
router.get('/', async (req, res) => {
  try {
    const { status, sort = '-createdAt' } = req.query;
    
    // Build filter object
    const filter = { assignedUser: req.user._id };
    if (status) filter.status = status;

    const tasks = await Task.find(filter).sort(sort).populate('dependencies', 'title status');
    
    res.json({
      success: true,
      count: tasks.length,
      data: tasks
    });
  } catch (error) {
    console.error('Get tasks error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get single task
// @route   GET /api/tasks/:id
// @access  Private
router.get('/:id', async (req, res) => {
  try {
    const task = await Task.findOne({
      _id: req.params.id,
      assignedUser: req.user._id
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    res.json({
      success: true,
      data: task
    });
  } catch (error) {
    console.error('Get task error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Create new task
// @route   POST /api/tasks
// @access  Private
router.post('/', [
  body('title')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Title must be between 1 and 100 characters'),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description cannot be more than 500 characters'),
  body('status')
    .optional()
    .isIn(['pending', 'completed'])
    .withMessage('Invalid status'),
  body('priority')
    .optional()
    .isIn(['high', 'medium', 'low'])
    .withMessage('Invalid priority level'),
  body('deadline')
    .optional()
    .isISO8601()
    .withMessage('Invalid date format'),
  body('categories')
    .optional()
    .isArray()
    .withMessage('Categories must be an array')
    .custom(value => {
      if (value && value.length > 5) {
        throw new Error('A task cannot have more than 5 categories');
      }
      return true;
    }),
  body('dependencies')
    .optional()
    .isArray()
    .withMessage('Dependencies must be an array of Task IDs')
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

    const taskData = {
      ...req.body,
      assignedUser: req.user._id
    };

    const task = await Task.create(taskData);
    
    // Populate for response and socket
    await task.populate('dependencies', 'title status');

    // Emit event
    try {
        socket.getIO().to(req.user._id.toString()).emit('task:create', task);
    } catch(e) { console.error('Socket emit failed', e); }

    res.status(201).json({
      success: true,
      data: task
    });
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Update task
// @route   PUT /api/tasks/:id
// @access  Private
router.put('/:id', [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Title must be between 1 and 100 characters'),
  body('description')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Description cannot be more than 500 characters'),
  body('status')
    .optional()
    .isIn(['pending', 'completed'])
    .withMessage('Invalid status'),
  body('priority')
    .optional()
    .isIn(['high', 'medium', 'low'])
    .withMessage('Invalid priority level'),
  body('deadline')
    .optional()
    .isISO8601()
    .withMessage('Invalid date format'),
  body('dependencies')
    .optional()
    .isArray()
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

    let task = await Task.findOne({
      _id: req.params.id,
      assignedUser: req.user._id
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    task = await Task.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    // Emit event
    try {
        await task.populate('dependencies', 'title status');
        socket.getIO().to(req.user._id.toString()).emit('task:update', task);
    } catch(e) { console.error('Socket emit failed', e); }

    res.json({
      success: true,
      data: task
    });
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Delete task
// @route   DELETE /api/tasks/:id
// @access  Private
router.delete('/:id', async (req, res) => {
  try {
    const task = await Task.findOne({
      _id: req.params.id,
      assignedUser: req.user._id
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: 'Task not found'
      });
    }

    await Task.findByIdAndDelete(req.params.id);

    try {
        socket.getIO().to(req.user._id.toString()).emit('task:delete', req.params.id);
    } catch(e) { console.error('Socket emit failed', e); }

    res.json({
      success: true,
      message: 'Task deleted successfully'
    });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;