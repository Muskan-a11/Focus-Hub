import api from './api';

export const chatAPI = {
    getRooms: () => api.get('/chat/rooms'),

    getRoomMessages: (roomId) => api.get(`/chat/rooms/${roomId}/messages`),

    sendMessage: (roomId, messageData) => api.post(`/chat/rooms/${roomId}/messages`, messageData),

    createRoom: (roomData) => api.post('/chat/rooms', roomData),

    inviteUser: (roomId, email) => api.post(`/chat/rooms/${roomId}/invite`, { email }),

    removeUser: (roomId, userId) => api.delete(`/chat/rooms/${roomId}/members/${userId}`),

    leaveRoom: (roomId) => api.delete(`/chat/rooms/${roomId}/leave`),

    getUsers: () => api.get('/chat/users'),

    // New Study Group Features
    addResource: (roomId, rData) => api.post(`/chat/rooms/${roomId}/resources`, rData),
    updateSession: (roomId, action, duration) => api.post(`/chat/rooms/${roomId}/session`, { action, duration })
};

export default chatAPI;
