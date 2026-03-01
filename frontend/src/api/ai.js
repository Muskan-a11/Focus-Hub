import api from '../services/api';

const aiAPI = {
    explain: (topic, level) => api.post('/ai/explain', { topic, level }),
    generateQuiz: (topic) => api.post('/ai/quiz', { topic }),
    createPlan: (subject, examDate) => api.post('/ai/plan', { subject, examDate }),
    generateSubtasks: (title, description) => api.post('/ai/subtasks', { title, description }),
    chat: (messages) => api.post('/ai/chat', { messages })
};

export default aiAPI;
