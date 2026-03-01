const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Comment = require('../models/Comment');
const Task = require('../models/Task');
const { protect } = require('../middleware/auth');

// @route   GET /api/comments/task/:taskId
// @desc    Get all comments for a specific task
// @access  Private
router.get('/task/:taskId', protect, async (req, res) => {
  try {
    const comments = await Comment.find({ task: req.params.taskId })
      .populate('user', 'name email')
      .sort({ createdAt: -1 });
    
    res.json(comments);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST /api/comments
// @desc    Create a new comment
// @access  Private
router.post(
  '/',
  protect,
  [
    body('content', 'Comment content is required').not().isEmpty(),
    body('content', 'Comment cannot be more than 500 characters').isLength({ max: 500 }),
    body('taskId', 'Task ID is required').not().isEmpty()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      // Check if task exists
      const task = await Task.findById(req.body.taskId);
      if (!task) {
        return res.status(404).json({ msg: 'Task not found' });
      }

      const newComment = new Comment({
        content: req.body.content,
        task: req.body.taskId,
        user: req.user._id
      });

      const comment = await newComment.save();
      
      // Populate user information before sending response
      await comment.populate('user', 'name email');

      res.json(comment);
    } catch (err) {
      console.error(err.message);
      res.status(500).send('Server Error');
    }
  }
);

// @route   DELETE /api/comments/:id
// @desc    Delete a comment
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({ msg: 'Comment not found' });
    }

    // Check user
    if (comment.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ msg: 'User not authorized' });
    }

    await comment.deleteOne();

    res.json({ msg: 'Comment removed' });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Comment not found' });
    }
    res.status(500).send('Server Error');
  }
});

module.exports = router;