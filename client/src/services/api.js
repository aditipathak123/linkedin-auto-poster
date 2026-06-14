import axios from 'axios';

const apiUrl = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000' : '');

const api = axios.create({
  baseURL: apiUrl,
  withCredentials: true,
  headers: {
    'Cache-Control': 'no-store',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  if ((config.method || 'get').toLowerCase() === 'get') {
    config.params = {
      ...(config.params || {}),
      _t: Date.now(),
    };
  }

  return config;
});

export const getActivity = () => api.get('/api/activity');
export const testLeetcodeActivity = (username) => api.get('/api/activity/leetcode', { params: { username } });
export const testPlatformActivity = (platform, username) => api.get(`/api/activity/test/${platform}`, { params: { username } });
export const getPostHistory = () => api.get('/api/post/history');
export const getPendingPosts = () => api.get('/api/post/pending');
export const generatePost = () => api.post('/api/post/generate');
export const approvePost = (id) => api.post(`/api/post/approve/${id}`);
export const skipPost = (id) => api.post(`/api/post/skip/${id}`);
export const updatePostContent = (id, content) => api.put(`/api/post/${id}`, { content });
export const regeneratePost = (id) => api.post(`/api/post/regenerate/${id}`);
export const restorePost = (id) => api.post(`/api/post/restore/${id}`);
export const archivePost = (id) => api.post(`/api/post/archive/${id}`);
export const deletePost = (id) => api.delete(`/api/post/${id}`);
export const uploadFile = (formData) => api.post('/api/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
export const getMe = () => api.get('/auth/me');
export const updateSettings = (data) => api.put('/auth/settings', data);
export const sendSupportMessage = (messages) => api.post('/api/support/chat', { messages });
export const getStyleMemories = () => api.get('/api/style-memory');
export const importStyleMemories = (posts) => api.post('/api/style-memory/import', { posts });
export default api;
