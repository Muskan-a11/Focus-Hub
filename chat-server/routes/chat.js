const express = require('express');
const { authenticateRequest } = require('../middleware/auth');
const roomManager = require('../utils/roomManager');

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateRequest);

// @desc    Get user's rooms
// @route   GET /api/chat/rooms
// @access  Private
router.get('/rooms', async (req, res) => {
  try {
    const rooms = await roomManager.getUserRooms(req.user._id);
    
    // Add online status for each room
    const roomsWithOnlineStatus = rooms.map(room => {
      const onlineUsers = roomManager.getOnlineUsersInRoom(room.roomId);
      return {
        ...room.toObject(),
        onlineUsers: onlineUsers.length,
        totalMembers: room.members.length
      };
    });

    res.json({
      success: true,
      data: roomsWithOnlineStatus
    });
  } catch (error) {
    console.error('Get rooms error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get room messages
// @route   GET /api/chat/rooms/:roomId/messages
// @access  Private
router.get('/rooms/:roomId/messages', async (req, res) => {
  try {
    const { roomId } = req.params;
    const { limit = 50, skip = 0 } = req.query;

    // Check if user is member of the room
    const userRooms = await roomManager.getUserRooms(req.user._id);
    const isMember = userRooms.some(room => room.roomId === roomId);

    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Not a member of this room'
      });
    }

    const messages = await roomManager.getRoomMessages(roomId, parseInt(limit), parseInt(skip));

    res.json({
      success: true,
      data: messages
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Create or join room
// @route   POST /api/chat/rooms
// @access  Private
router.post('/rooms', async (req, res) => {
  try {
    const { roomId, name, description } = req.body;

    if (!roomId || !name) {
      return res.status(400).json({
        success: false,
        message: 'Room ID and name are required'
      });
    }

    // Create or get room
    const room = await roomManager.createOrGetRoom(roomId, name, description);
    
    // Add user as member
    await roomManager.addMemberToRoom(roomId, req.user);

    res.status(201).json({
      success: true,
      data: room
    });
  } catch (error) {
    console.error('Create room error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get online users in room
// @route   GET /api/chat/rooms/:roomId/online-users
// @access  Private
router.get('/rooms/:roomId/online-users', async (req, res) => {
  try {
    const { roomId } = req.params;

    // Check if user is member of the room
    const userRooms = await roomManager.getUserRooms(req.user._id);
    const isMember = userRooms.some(room => room.roomId === roomId);

    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Not a member of this room'
      });
    }

    const onlineUsers = roomManager.getOnlineUsersInRoom(roomId);

    res.json({
      success: true,
      data: onlineUsers
    });
  } catch (error) {
    console.error('Get online users error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get user's online status
// @route   GET /api/chat/users/:userId/status
// @access  Private
router.get('/users/:userId/status', async (req, res) => {
  try {
    const { userId } = req.params;
    const isOnline = roomManager.isUserOnline(userId);

    res.json({
      success: true,
      data: {
        userId,
        isOnline
      }
    });
  } catch (error) {
    console.error('Get user status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router; 