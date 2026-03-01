const express = require('express');
const { authenticateRequest } = require('../middleware/auth');
const roomManager = require('../utils/roomManager');
const aiService = require('../utils/aiService');

const router = express.Router();

router.use(authenticateRequest);

// @desc    Summarize recent messages in a room
// @route   POST /api/chat/ai/summarize
// @access  Private
router.post('/summarize', async (req, res) => {
    try {
        const { roomId, messageCount = 50 } = req.body;

        // Check if user is member
        const userRooms = await roomManager.getUserRooms(req.user._id);
        const isMember = userRooms.some(room => room.roomId === roomId);

        if (!isMember) {
            return res.status(403).json({
                success: false,
                message: 'Access denied: Not a member of this room'
            });
        }

        // Get recent messages
        const messages = await roomManager.getRoomMessages(roomId, messageCount);

        if (messages.length === 0) {
            return res.json({
                success: true,
                data: "No messages to summarize."
            });
        }

        const summary = await aiService.summarizeMessages(messages);

        res.json({
            success: true,
            data: summary
        });
    } catch (error) {
        console.error('AI Route Error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'Failed to generate summary'
        });
    }
});

module.exports = router;
