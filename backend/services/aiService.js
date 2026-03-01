const axios = require('axios');
const env = require('../config/env');

/**
 * Generate a summary for the given text using Google Gemini
 * @param {string} text - The text to summarize
 * @returns {Promise<string>} - The generated summary
 */
exports.generateSummary = async (text) => {
    if (!env.GEMINI_API_KEY) {
        console.warn('DEBUG: GEMINI_API_KEY is missing in env');
        throw new Error('Gemini API key is not configured');
    } else {
        console.log(`DEBUG: Using Gemini API Key (Len: ${env.GEMINI_API_KEY.length}, Prefix: ${env.GEMINI_API_KEY.substring(0, 5)}...)`);
    }

    try {
        const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
            {
                contents: [{
                    parts: [{
                        text: `You are a helpful assistant that summarizes text concisely. Please summarize the following text:\n\n${text}`
                    }]
                }]
            }
        );

        if (!response.data.candidates || !response.data.candidates[0]) {
            return "Summary unavailable.";
        }

        return response.data.candidates[0].content.parts[0].text.trim();
    } catch (error) {
        console.error('Gemini Summary Error:', error.response?.data || error.message);
        throw new Error('Failed to generate summary');
    }
};

/**
 * Extract key points from the given text using Google Gemini
 * @param {string} text - The text to analyze
 * @returns {Promise<string[]>} - Array of key points
 */
exports.extractKeyPoints = async (text) => {
    if (!env.GEMINI_API_KEY) {
        throw new Error('Gemini API key is not configured');
    }

    try {
        const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
            {
                contents: [{
                    parts: [{
                        text: `You are a helpful assistant that extracts key points from text. Extract the main key points from the following text and return them as a JSON array of strings. Do not include markdown code blocks.\n\nText: ${text}`
                    }]
                }]
            }
        );

        if (!response.data.candidates || !response.data.candidates[0]) {
            return [];
        }

        const content = response.data.candidates[0].content.parts[0].text.trim();
        const jsonStr = content.replace(/^```json/, '').replace(/^```/, '').replace(/```$/, '').trim();

        return JSON.parse(jsonStr);
    } catch (error) {
        console.error('Gemini Key Points Error:', error.response?.data || error.message);
        return [];
    }
};

/**
 * Explain a topic in simple terms
 * @param {string} topic - The topic to explain
 * @param {string} level - Simplification level (e.g. "5 year old", "high school student")
 * @returns {Promise<string>} - The explanation
 */
exports.explainTopic = async (topic, level = 'high school student') => {
    if (!env.GEMINI_API_KEY) throw new Error('Gemini API key is not configured');

    try {
        const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
            {
                contents: [{
                    parts: [{
                        text: `You are an expert tutor. Explain concepts simply and clearly for a ${level}. Use Markdown formatting. Topic: ${topic}`
                    }]
                }]
            }
        );

        if (!response.data.candidates || !response.data.candidates[0]) {
            return "Unable to explain topic at this time.";
        }

        return response.data.candidates[0].content.parts[0].text.trim();
    } catch (error) {
        console.error('Gemini Explain Error:', error.response?.data || error.message);
        throw new Error('AI explanation failed');
    }
};

/**
 * Generate a quiz for a topic
 * @param {string} topic - The topic
 * @returns {Promise<Object[]>} - Array of question objects
 */
exports.generateQuiz = async (topic) => {
    if (!env.GEMINI_API_KEY) throw new Error('Gemini API key is not configured');

    try {
        const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
            {
                contents: [{
                    parts: [{
                        text: `You are a quiz generator. Generate a short quiz on: ${topic}. Return ONLY a raw JSON array of 3 multiple choice questions objects. Each object must have: "question", "options" (array of 4 strings), "correctAnswer" (exact string match from options), and "explanation". Do not wrap in markdown code blocks.`
                    }]
                }]
            }
        );

        if (!response.data.candidates || !response.data.candidates[0]) {
            throw new Error('No quiz generated');
        }

        const content = response.data.candidates[0].content.parts[0].text.trim();
        const cleanJson = content.replace(/^```json/, '').replace(/^```/, '').replace(/```$/, '').trim();
        return JSON.parse(cleanJson);
    } catch (error) {
        console.error('Gemini Quiz Error:', error.response?.data || error.message);
        throw new Error('AI quiz failed');
    }
};

/**
 * Create a revision plan
 * @param {string} subject - Subject name
 * @param {string} examDate - Date of exam
 * @returns {Promise<string>} - Markdown formatted plan
 */
exports.createRevisionPlan = async (subject, examDate) => {
    if (!env.GEMINI_API_KEY) throw new Error('Gemini API key is not configured');

    try {
        const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
            {
                contents: [{
                    parts: [{
                        text: `You are a study planner. Create a daily revision table leading up to the exam. Return the response in Markdown format. I have a ${subject} exam on ${examDate}. Create a revision plan starting from today.`
                    }]
                }]
            }
        );

        if (!response.data.candidates || !response.data.candidates[0]) {
            return "Revision plan unavailable.";
        }

        return response.data.candidates[0].content.parts[0].text.trim();
    } catch (error) {
        console.error('Gemini Plan Error:', error.response?.data || error.message);
        throw new Error('AI planning failed');
    }
};

/**
 * Generate subtasks for a task
 * @param {string} taskDescription - The task description
 * @returns {Promise<string[]>} - Array of subtasks
 */
exports.generateSubtasks = async (taskDescription) => {
    if (!env.GEMINI_API_KEY) throw new Error('Gemini API key is not configured');

    try {
        const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
            {
                contents: [{
                    parts: [{
                        text: `You are a task management assistant. Break down the following task into 3-5 smaller, actionable subtasks. Return ONLY a JSON array of strings. Do not include markdown code blocks. Task: ${taskDescription}`
                    }]
                }]
            }
        );

        if (!response.data.candidates || !response.data.candidates[0]) {
            return [];
        }

        const content = response.data.candidates[0].content.parts[0].text.trim();
        const cleanJson = content.replace(/^```json/, '').replace(/^```/, '').replace(/```$/, '').trim();
        return JSON.parse(cleanJson);
    } catch (error) {
        console.error('Gemini Subtasks Error:', error.response?.data || error.message);
        return [];
    }
};

/**
 * Generate flashcards from text
 * @param {string} text - The content to generate flashcards from
 * @returns {Promise<Object[]>} - Array of {front, back} objects
 */
exports.generateFlashcards = async (text) => {
    if (!env.GEMINI_API_KEY) throw new Error('Gemini API key is not configured');

    try {
        const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
            {
                contents: [{
                    parts: [{
                        text: `You are a study assistant. Create 5 flashcards from the text. Return ONLY a JSON array of objects with "front" and "back" properties. Do not include markdown code blocks. Text: ${text}`
                    }]
                }]
            }
        );

        if (!response.data.candidates || !response.data.candidates[0]) {
            return [];
        }

        const content = response.data.candidates[0].content.parts[0].text.trim();
        const cleanJson = content.replace(/^```json/, '').replace(/^```/, '').replace(/```$/, '').trim();
        return JSON.parse(cleanJson);
    } catch (error) {
        console.error('Gemini Flashcards Error:', error.response?.data || error.message);
        return [];
    }
};

/**
 * Suggest tags for a note
 * @param {string} text - The note content
 * @returns {Promise<string[]>} - Array of tags
 */
exports.suggestTags = async (text) => {
    if (!env.GEMINI_API_KEY) throw new Error('Gemini API key is not configured');

    try {
        const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
            {
                contents: [{
                    parts: [{
                        text: `You are a categorization assistant. Suggest 3-5 short tags for this text. Return ONLY a JSON array of strings. Do not include markdown code blocks. Text: ${text}`
                    }]
                }]
            }
        );

        if (!response.data.candidates || !response.data.candidates[0]) {
            return [];
        }

        const content = response.data.candidates[0].content.parts[0].text.trim();
        const cleanJson = content.replace(/^```json/, '').replace(/^```/, '').replace(/```$/, '').trim();
        return JSON.parse(cleanJson);
    } catch (error) {
        console.error('Gemini Tags Error:', error.response?.data || error.message);
        return [];
    }
};

/**
 * Generate flashcards from a topic
 * @param {string} topic - The topic to generate cards for
 * @returns {Promise<Object[]>} - Array of {front, back} objects
 */
exports.generateFlashcardsFromTopic = async (topic) => {
    if (!env.GEMINI_API_KEY) throw new Error('Gemini API key is not configured');

    try {
        const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
            {
                contents: [{
                    parts: [{
                        text: `You are a teacher. Create 5 challenging flashcards about the following topic. Return ONLY a JSON array of objects with "front" (question) and "back" (answer) properties. Do not include markdown code blocks. Topic: ${topic}`
                    }]
                }]
            }
        );

        if (!response.data.candidates || !response.data.candidates[0]) {
            return [];
        }

        const content = response.data.candidates[0].content.parts[0].text.trim();
        const cleanJson = content.replace(/^```json/, '').replace(/^```/, '').replace(/```$/, '').trim();
        return JSON.parse(cleanJson);
    } catch (error) {
        console.error('Gemini Flashcards Topic Error:', error.response?.data || error.message);
        return [];
    }
};

/**
 * Chat with the AI Tutor with context using Google Gemini
 * @param {Array} messages - History of messages
 * @returns {Promise<string>} - AI response
 */
exports.chatWithTutor = async (messages) => {
    if (!env.GEMINI_API_KEY) {
        console.warn('DEBUG: GEMINI_API_KEY is missing in chatWithTutor');
        throw new Error('Gemini API key is not configured');
    }

    // Gemini expects a different format for history.
    // We'll convert OpenAI-style messages to Gemini contents.
    // Filter out system messages and ensure alternating roles.
    // CRITICAL: Gemini requires the first message to be 'user'.
    let rawContents = messages
        .filter(msg => msg.role !== 'system')
        .map(msg => ({
            role: msg.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: msg.content }]
        }));

    // Ensure it starts with 'user'
    while (rawContents.length > 0 && rawContents[0].role !== 'user') {
        rawContents.shift();
    }

    // Merge consecutive same-role messages
    let contents = [];
    if (rawContents.length > 0) {
        contents.push(rawContents[0]);
        for (let i = 1; i < rawContents.length; i++) {
            if (rawContents[i].role === contents[contents.length - 1].role) {
                contents[contents.length - 1].parts[0].text += "\n" + rawContents[i].parts[0].text;
            } else {
                contents.push(rawContents[i]);
            }
        }
    }

    // If still empty after filtering, add a dummy or return error
    if (contents.length === 0) {
        throw new Error('Chat history must contain at least one user message');
    }

    // System instruction as a separate field in the request body
    const systemInstructionContent = `You are an advanced AI Tutor for the FocusHub app. 
    - Your goal is to help students learn effectively.
    - Support multi-language queries if asked.
    - If the user provides code, check for errors and explain the fix step-by-step.
    - Be encouraging and concise.
    - Use Markdown for code blocks and bold text.`;

    try {
        const response = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`,
            {
                contents: contents,
                systemInstruction: {
                    parts: [{ text: systemInstructionContent }]
                },
                generationConfig: {
                    temperature: 0.7,
                    maxOutputTokens: 1000
                }
            }
        );

        if (!response.data.candidates || !response.data.candidates[0]) {
            console.error('Gemini API Warning: No candidates returned', response.data);
            return "I'm sorry, I couldn't generate a response. Please try again.";
        }

        return response.data.candidates[0].content.parts[0].text.trim();
    } catch (error) {
        console.error('Gemini Chat Error:', error.response?.data || error.message);
        throw new Error('Failed to get response from AI Tutor');
    }
};
