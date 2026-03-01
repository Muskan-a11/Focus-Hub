const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const aiService = require('../services/aiService');

router.use(protect);

router.post('/explain', async (req, res) => {
    try {
        const { topic, level } = req.body;
        const result = await aiService.explainTopic(topic, level);
        res.json({ success: true, data: result });
    } catch (error) {
        console.error('Explain Error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'AI explanation failed',
            details: error.response?.data?.error?.message || null
        });
    }
});

router.post('/quiz', async (req, res) => {
    try {
        const { topic } = req.body;
        const result = await aiService.generateQuiz(topic);
        res.json({ success: true, data: result });
    } catch (error) {
        console.error('Quiz Error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'AI quiz failed',
            details: error.response?.data?.error?.message || null
        });
    }
});

router.post('/plan', async (req, res) => {
    try {
        const { subject, examDate } = req.body;
        const result = await aiService.createRevisionPlan(subject, examDate);
        res.json({ success: true, data: result });
    } catch (error) {
        console.error('Plan Error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'AI planning failed',
            details: error.response?.data?.error?.message || null
        });
    }
});

router.post('/chat', async (req, res) => {
    try {
        const { messages } = req.body;
        const result = await aiService.chatWithTutor(messages);
        res.json({ success: true, data: result });
    } catch (error) {
        console.error('Chat Error:', error);
        res.status(500).json({
            success: false,
            message: error.message || 'AI chat failed',
            details: error.response?.data?.error?.message || null
        });
    }
});

module.exports = router;
