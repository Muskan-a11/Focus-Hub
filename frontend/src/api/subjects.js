import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const getAuthHeader = () => {
    const token = localStorage.getItem('token');
    return { headers: { Authorization: `Bearer ${token}` } };
};

const subjects = {
    getAll: async () => {
        const response = await axios.get(`${API_URL}/subjects`, getAuthHeader());
        return response.data;
    },

    create: async (subjectData) => {
        const response = await axios.post(`${API_URL}/subjects`, subjectData, getAuthHeader());
        return response.data;
    },

    update: async (id, subjectData) => {
        const response = await axios.put(`${API_URL}/subjects/${id}`, subjectData, getAuthHeader());
        return response.data;
    },

    delete: async (id) => {
        const response = await axios.delete(`${API_URL}/subjects/${id}`, getAuthHeader());
        return response.data;
    },

    generatePlan: async (id) => {
        const response = await axios.post(`${API_URL}/subjects/${id}/plan`, {}, getAuthHeader());
        return response.data;
    }
};

export default subjects;
