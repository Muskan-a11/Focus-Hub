import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const getAuthHeader = () => {
    const token = localStorage.getItem('token');
    return { headers: { Authorization: `Bearer ${token}` } };
};

const notes = {
    getAll: async (subjectId = null) => {
        const url = subjectId ? `${API_URL}/notes?subject=${subjectId}` : `${API_URL}/notes`;
        const response = await axios.get(url, getAuthHeader());
        return response.data;
    },

    getOne: async (id) => {
        const response = await axios.get(`${API_URL}/notes/${id}`, getAuthHeader());
        return response.data;
    },

    create: async (noteData) => {
        const response = await axios.post(`${API_URL}/notes`, noteData, getAuthHeader());
        return response.data;
    },

    update: async (id, noteData) => {
        const response = await axios.put(`${API_URL}/notes/${id}`, noteData, getAuthHeader());
        return response.data;
    },

    delete: async (id) => {
        const response = await axios.delete(`${API_URL}/notes/${id}`, getAuthHeader());
        return response.data;
    },

    generateSummary: async (id) => {
        const response = await axios.post(`${API_URL}/notes/${id}/summarize`, {}, getAuthHeader());
        return response.data;
    },

    // AI Features
    generateFlashcards: async (id) => {
        const response = await axios.post(`${API_URL}/notes/${id}/flashcards`, {}, getAuthHeader());
        return response.data;
    },
    suggestTags: async (id) => {
        const response = await axios.post(`${API_URL}/notes/${id}/tags`, {}, getAuthHeader());
        return response.data;
    },

    // Collaboration
    share: async (id, userId) => {
        const response = await axios.post(`${API_URL}/notes/${id}/share`, { userId }, getAuthHeader());
        return response.data;
    }
};

export default notes;
