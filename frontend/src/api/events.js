import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const getAuthHeader = () => {
    const token = localStorage.getItem('token');
    return { headers: { Authorization: `Bearer ${token}` } };
};

const events = {
    getAll: async () => {
        const response = await axios.get(`${API_URL}/events`, getAuthHeader());
        return response.data;
    },

    create: async (data) => {
        const response = await axios.post(`${API_URL}/events`, data, getAuthHeader());
        return response.data;
    },

    update: async (id, data) => {
        const response = await axios.put(`${API_URL}/events/${id}`, data, getAuthHeader());
        return response.data;
    },

    delete: async (id) => {
        const response = await axios.delete(`${API_URL}/events/${id}`, getAuthHeader());
        return response.data;
    }
};

export default events;
