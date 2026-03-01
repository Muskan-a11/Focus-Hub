import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const getAuthHeader = () => {
    const token = localStorage.getItem('token');
    return { headers: { Authorization: `Bearer ${token}` } };
};

const flashcards = {
    getAll: async (subjectId = null) => {
        const url = subjectId ? `${API_URL}/flashcards?subject=${subjectId}` : `${API_URL}/flashcards`;
        const response = await axios.get(url, getAuthHeader());
        return response.data;
    },

    getDue: async (subjectId = null) => {
        const url = subjectId
            ? `${API_URL}/flashcards/due?subject=${subjectId}`
            : `${API_URL}/flashcards/due`;
        const response = await axios.get(url, getAuthHeader());
        return response.data;
    },

    create: async (data) => {
        const response = await axios.post(`${API_URL}/flashcards`, data, getAuthHeader());
        return response.data;
    },

    update: async (id, data) => {
        const response = await axios.put(`${API_URL}/flashcards/${id}`, data, getAuthHeader());
        return response.data;
    },

    delete: async (id) => {
        const response = await axios.delete(`${API_URL}/flashcards/${id}`, getAuthHeader());
        return response.data;
    },

    review: async (id, quality) => {
        const response = await axios.post(
            `${API_URL}/flashcards/${id}/review`,
            { quality },
            getAuthHeader()
        );
        return response.data;
    },

    generateFromTopic: async (topic, subjectId) => {
        const response = await axios.post(
            `${API_URL}/flashcards/generate`,
            { topic, subjectId },
            getAuthHeader()
        );
        return response.data;
    }
};

export default flashcards;
