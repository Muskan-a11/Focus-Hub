import { io } from 'socket.io-client';

let socket;

export const initSocket = (token) => {
    if (socket) return socket;

    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    // Socket.io usually connects to root, not /api, unless namespaced.
    // Our backend init attaches to 'server', so it's on port 5000.
    // The API_URL might include '/api' suffix, we need base URL.
    const baseUrl = API_URL.replace('/api', '');

    socket = io(baseUrl, {
        withCredentials: true
    });

    socket.on('connect', () => {
        // console.log('Socket connected');
        // We can emit 'join' here if we had the userId, or rely on component to do it.
        // Ideally we pass userId / token payload decoding here, but let's keep it simple.
    });

    return socket;
};

export const getSocket = () => socket;
export const disconnectSocket = () => {
    if (socket) socket.disconnect();
    socket = null;
};
