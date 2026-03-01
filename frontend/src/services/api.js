import axios from 'axios'

// Create axios instance
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// Auth API
export const authAPI = {
  register: (name, email, password) =>
    api.post('/auth/register', { name, email, password }),

  login: (email, password) =>
    api.post('/auth/login', { email, password }),

  getMe: () => api.get('/auth/me'),
}

// Tasks API
export const tasksAPI = {
  getAll: (params = {}) => api.get('/tasks', { params }),

  getById: (id) => api.get(`/tasks/${id}`),

  create: (taskData) => api.post('/tasks', taskData),

  update: (id, taskData) => api.put(`/tasks/${id}`, taskData),

  delete: (id) => api.delete(`/tasks/${id}`),
}

// Pomodoro API
export const pomodoroAPI = {
  createSession: (sessionData) => api.post('/pomodoro-sessions', sessionData),

  getSessions: (params = {}) => api.get('/pomodoro-sessions', { params }),

  getStats: (params = {}) => api.get('/pomodoro-sessions/stats', { params }),

  getAnalytics: (params = {}) => api.get('/pomodoro-sessions/analytics', { params }),

  getRecommendations: () => api.get('/pomodoro-sessions/recommendations'),

  getExport: () => api.get('/pomodoro-sessions/export', { responseType: 'blob' }),
}

// Chat API
export const chatAPI = {
  getRooms: () => api.get('/chat/rooms'),

  getRoomMessages: (roomId) => api.get(`/chat/rooms/${roomId}/messages`),

  sendMessage: (roomId, messageData) => api.post(`/chat/rooms/${roomId}/messages`, messageData),

  createRoom: (roomData) => api.post('/chat/rooms', roomData),

  inviteUser: (roomId, email) => api.post(`/chat/rooms/${roomId}/invite`, { email }),

  removeUser: (roomId, userId) => api.delete(`/chat/rooms/${roomId}/members/${userId}`),

  leaveRoom: (roomId) => api.delete(`/chat/rooms/${roomId}/leave`),

  getUsers: () => api.get('/chat/users'),

  addResource: (roomId, rData) => api.post(`/chat/rooms/${roomId}/resources`, rData),

  updateSession: (roomId, action, duration) => api.post(`/chat/rooms/${roomId}/session`, { action, duration }),

  getRoomEvents: (roomId) => api.get(`/chat/rooms/${roomId}/events`),

  createRoomEvent: (roomId, eventData) => api.post(`/chat/rooms/${roomId}/events`, eventData),

  summarizeRoom: (roomId, messageCount) => api.post('/chat/ai/summarize', { roomId, messageCount }),

  searchMessages: (roomId, params) => api.get(`/chat/rooms/${roomId}/search`, { params }),
}

// Standup API
export const standupAPI = {
  getAll: (params = {}) => api.get('/standup', { params }),

  getById: (id) => api.get(`/standup/${id}`),

  create: (standupData) => api.post('/standup', standupData),

  update: (id, standupData) => api.put(`/standup/${id}`, standupData),

  delete: (id) => api.delete(`/standup/${id}`),

  generateSummary: () => api.post('/standup/summary'),
}

// Notes API
export const noteAPI = {
  getAll: (params = {}) => api.get('/notes', { params }),
  getById: (id) => api.get(`/notes/${id}`),
  create: (data) => api.post('/notes', data),
  update: (id, data) => api.put(`/notes/${id}`, data),
  delete: (id) => api.delete(`/notes/${id}`),
}

// Flashcards API
export const flashcardAPI = {
  getAll: (params = {}) => api.get('/flashcards', { params }),
  getById: (id) => api.get(`/flashcards/${id}`),
  create: (data) => api.post('/flashcards', data),
  update: (id, data) => api.put(`/flashcards/${id}`, data),
  delete: (id) => api.delete(`/flashcards/${id}`),
  getDue: (params = {}) => api.get('/flashcards/due', { params }),
}

export default api