import axios from 'axios';

const API_URL = 'http://localhost:3000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Message API
export const messageAPI = {
  // Lấy lịch sử chat với 1 user
  getChatHistory: async (userId) => {
    const response = await api.get(`/messages/${userId}`);
    return response.data;
  },

  // Lấy danh sách conversations
  getConversations: async () => {
    const response = await api.get('/messages/conversations');
    return response.data;
  },

  // Gửi tin nhắn (HTTP - backup)
  sendMessage: async (receiverId, content) => {
    const response = await api.post('/messages', {
      receiverId,
      content
    });
    return response.data;
  },

  // Đánh dấu tin nhắn đã đọc
  markAsRead: async (messageIds) => {
    const response = await api.put('/messages/read', {
      messageIds
    });
    return response.data;
  }
};

// Auth API (nếu cần)
export const authAPI = {
  login: async (email, password) => {
    const response = await api.post('/auth/login', {
      email,
      password
    });
    return response.data;
  },

  register: async (username, email, password) => {
    const response = await api.post('/auth/register', {
      username,
      email,
      password
    });
    return response.data;
  },

  getCurrentUser: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  }
};

export default api;