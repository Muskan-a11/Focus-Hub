const express = require('express');
const { body, validationResult } = require('express-validator');
const Room = require('../models/Room');
const Message = require('../models/Message');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @desc    Get user's chat rooms
// @route   GET /api/chat/rooms
// @access  Private
router.get('/rooms', protect, async (req, res) => {
  try {
    const rooms = await Room.find({
      'members.user': req.user._id,
      isActive: true
    })
      .populate('createdBy', 'name email')
      .populate('members.user', 'name email')
      .sort({ updatedAt: -1 });

    res.json({
      success: true,
      data: rooms
    });
  } catch (error) {
    console.error('Error fetching rooms:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get messages for a specific room
// @route   GET /api/chat/rooms/:roomId/messages
// @access  Private
router.get('/rooms/:roomId/messages', protect, async (req, res) => {
  try {
    const { roomId } = req.params;

    // Check if room exists and user is member
    const room = await Room.findById(roomId);
    if (!room || !room.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    if (!room.isMember(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this room'
      });
    }

    const messages = await Message.find({ room: roomId })
      .populate('user', 'name email')
      .sort({ createdAt: 1 })
      .limit(100); // Limit to last 100 messages for performance

    res.json({
      success: true,
      data: messages
    });
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Send a message to a room
// @route   POST /api/chat/rooms/:roomId/messages
// @access  Private
router.post('/rooms/:roomId/messages', [
  body('content')
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Message content must be between 1 and 1000 characters'),
  body('messageType')
    .optional()
    .isIn(['text', 'system', 'task-completed'])
    .withMessage('Invalid message type')
], protect, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { roomId } = req.params;
    const { content, messageType = 'text' } = req.body;

    // Check if room exists
    const room = await Room.findById(roomId);
    if (!room || !room.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    // Create new message
    const message = await Message.create({
      content,
      messageType,
      user: req.user._id,
      room: roomId
    });

    // Populate user info
    await message.populate('user', 'name email');

    res.status(201).json({
      success: true,
      data: message
    });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Create a new chat room
// @route   POST /api/chat/rooms
// @access  Private
router.post('/rooms', [
  body('name')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Room name must be between 1 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description must be less than 500 characters'),
  body('isPrivate')
    .optional()
    .isBoolean()
    .withMessage('isPrivate must be a boolean')
], protect, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { name, description = '', isPrivate = false } = req.body;

    // Check if room with same name already exists
    const existingRoom = await Room.findOne({
      name: { $regex: new RegExp(`^${name}$`, 'i') },
      isActive: true
    });

    if (existingRoom) {
      return res.status(400).json({
        success: false,
        message: 'Room with this name already exists'
      });
    }

    // Create new room with creator as admin
    const room = await Room.create({
      name,
      description,
      isPrivate,
      createdBy: req.user._id,
      members: [{
        user: req.user._id,
        role: 'admin',
        joinedAt: new Date()
      }]
    });

    // Populate creator and member info
    await room.populate('createdBy', 'name email');
    await room.populate('members.user', 'name email');

    res.status(201).json({
      success: true,
      data: room
    });
  } catch (error) {
    console.error('Error creating room:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Invite user to room
// @route   POST /api/chat/rooms/:roomId/invite
// @access  Private
router.post('/rooms/:roomId/invite', [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email')
], protect, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { roomId } = req.params;
    const { email } = req.body;

    // Check if room exists
    const room = await Room.findById(roomId);
    if (!room || !room.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    // Check if user is admin of the room
    if (!room.isAdmin(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Only room admins can invite users'
      });
    }

    // Find user by email
    const userToInvite = await User.findOne({ email });
    if (!userToInvite) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if user is already a member
    if (room.isMember(userToInvite._id)) {
      return res.status(400).json({
        success: false,
        message: 'User is already a member of this room'
      });
    }

    // Add user to room
    room.members.push({
      user: userToInvite._id,
      role: 'member',
      joinedAt: new Date()
    });

    await room.save();
    await room.populate('members.user', 'name email');

    res.json({
      success: true,
      message: 'User invited successfully',
      data: room
    });
  } catch (error) {
    console.error('Error inviting user:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Remove user from room
// @route   DELETE /api/chat/rooms/:roomId/members/:userId
// @access  Private
router.delete('/rooms/:roomId/members/:userId', protect, async (req, res) => {
  try {
    const { roomId, userId } = req.params;

    // Check if room exists
    const room = await Room.findById(roomId);
    if (!room || !room.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    // Check if user is admin of the room
    if (!room.isAdmin(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Only room admins can remove users'
      });
    }

    // Remove user from room
    room.members = room.members.filter(member => member.user.toString() !== userId);
    await room.save();

    res.json({
      success: true,
      message: 'User removed from room successfully'
    });
  } catch (error) {
    console.error('Error removing user:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Leave room
// @route   DELETE /api/chat/rooms/:roomId/leave
// @access  Private
router.delete('/rooms/:roomId/leave', protect, async (req, res) => {
  try {
    const { roomId } = req.params;

    // Check if room exists
    const room = await Room.findById(roomId);
    if (!room || !room.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Room not found'
      });
    }

    // Check if user is member of the room
    if (!room.isMember(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this room'
      });
    }

    // Remove user from room
    room.members = room.members.filter(member => member.user.toString() !== req.user._id.toString());
    await room.save();

    res.json({
      success: true,
      message: 'Left room successfully'
    });
  } catch (error) {
    console.error('Error leaving room:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get all users (for invitation)
// @route   GET /api/chat/users
// @access  Private
router.get('/users', protect, async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.user._id } })
      .select('name email')
      .sort({ name: 1 });

    res.json({
      success: true,
      data: users
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Add resource to room
// @route   POST /api/chat/rooms/:roomId/resources
// @access  Private
router.post('/rooms/:roomId/resources', [
  body('type').isIn(['link', 'note']),
  body('title').trim().notEmpty(),
  body('content').trim().notEmpty()
], protect, async (req, res) => {
  try {
    const { roomId } = req.params;
    const room = await Room.findById(roomId);
    if (!room || !room.isMember(req.user._id)) return res.status(403).json({ success: false });

    room.resources.push({
      type: req.body.type,
      title: req.body.title,
      content: req.body.content,
      addedBy: req.user._id
    });
    await room.save();
    res.json({ success: true, data: room.resources });
  } catch (err) {
    res.status(500).json({ success: false });
  }
});

// @desc    Manage group session
// @route   POST /api/chat/rooms/:roomId/session
// @access  Private
router.post('/rooms/:roomId/session', protect, async (req, res) => {
  try {
    const { roomId } = req.params;
    const { action, duration } = req.body; // action: 'start', 'stop'

    const room = await Room.findById(roomId);
    if (!room || !room.isMember(req.user._id)) return res.status(403).json({ success: false });

    if (action === 'start') {
      room.activeSession = {
        startTime: new Date(),
        duration: duration || 25,
        status: 'active',
        startedBy: req.user._id
      };
    } else {
      room.activeSession = { status: 'completed' };
    }

    await room.save();
    res.json({ success: true, data: room.activeSession });
  } catch (err) {
    res.status(500).json({ success: false });
  }
});

// @desc    Get room events (Shared Calendar)
// @route   GET /api/chat/rooms/:roomId/events
// @access  Private
router.get('/rooms/:roomId/events', protect, async (req, res) => {
  try {
    const { roomId } = req.params;
    const room = await Room.findById(roomId);
    if (!room || !room.isMember(req.user._id)) return res.status(403).json({ success: false });

    // Fetch events linked to this room
    const Event = require('../models/Event');
    const events = await Event.find({ room: roomId }).populate('user', 'name');

    res.json({ success: true, data: events });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
});

// @desc    Create room event
// @route   POST /api/chat/rooms/:roomId/events
// @access  Private
router.post('/rooms/:roomId/events', protect, async (req, res) => {
  try {
    const { roomId } = req.params;
    const room = await Room.findById(roomId);
    if (!room || !room.isMember(req.user._id)) return res.status(403).json({ success: false });

    const Event = require('../models/Event');
    const event = await Event.create({
      ...req.body,
      user: req.user._id,
      room: roomId
    });

    const io = require('../socket').getIO();
    io.to(roomId).emit('room:event_added', event);

    res.json({ success: true, data: event });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false });
  }
});

// @desc    Search messages in a room
// @route   GET /api/chat/rooms/:roomId/search
// @access  Private
router.get('/rooms/:roomId/search', protect, async (req, res) => {
  try {
    const { roomId } = req.params;
    const { q, tag, user: userId } = req.query;

    const room = await Room.findById(roomId);
    if (!room || !room.isActive || !room.isMember(req.user._id)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    let query = { room: roomId };

    if (q) {
      query.content = { $regex: q, $options: 'i' };
    }

    if (tag) {
      query.tags = tag;
    }

    if (userId) {
      query.user = userId;
    }

    const messages = await Message.find(query)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({
      success: true,
      data: messages
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router; 