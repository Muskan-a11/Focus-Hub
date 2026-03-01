const axios = require('axios');
const env = require('../config/env');

exports.summarizeMessages = async (messages) => {
    try {
        if (!env.GEMINI_API_KEY) {
            throw new Error('GEMINI_API_KEY is not configured');
        }

        const formattedMessages = messages.map(m => `${m.user.name}: ${m.content}`).join('\n');
        const prompt = `You are a helpful assistant that summarizes chat conversations for students. Provide a concise summary of the main topics discussed, any decisions made, and pending tasks.\n\nPlease summarize the following chat messages:\n\n${formattedMessages}`;

        const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
            {
                contents: [{
                    parts: [{
                        text: prompt
                    }]
                }],
                generationConfig: {
                    maxOutputTokens: 500,
                    temperature: 0.5
                }
            },
            {
                headers: {
                    'Content-Type': 'application/json'
                }
            }
        );

        if (!response.data.candidates || !response.data.candidates[0]) {
            console.error('Gemini Summary Error: No candidates returned', response.data);
            return "Summary unavailable at this time.";
        }

        const summary = response.data.candidates[0].content.parts[0].text;
        return summary.trim();
    } catch (error) {
        console.error('Gemini Summarization Detailed Error:', error.response?.data || error.message);
        throw new Error('Failed to generate summary with Gemini');
    }
};
