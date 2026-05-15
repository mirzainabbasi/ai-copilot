import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const auth = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

export const projects = {
  list: (params) => api.get('/projects', { params }),
  getById: (id) => api.get(`/projects/${id}`),
  create: (data) => api.post('/projects', data),
  update: (id, data) => api.put(`/projects/${id}`, data),
  remove: (id) => api.delete(`/projects/${id}`),
};

export const cad = {
  generate: (data) => api.post('/cad/generate', data),
  listByProject: (projectId) => api.get(`/cad/project/${projectId}`),
  getById: (id) => api.get(`/cad/${id}`),
  getStl: (id) => api.get(`/cad/${id}/stl`, { responseType: 'arraybuffer' }),
  update: (id, data) => api.put(`/cad/${id}`, data),
  regenerateScript: (id) => api.post(`/cad/${id}/regenerate`),
};

export const simulations = {
  list: () => api.get('/simulations'),
  suggest: (projectId) => api.post(`/simulations/suggest/${projectId}`),
  create: (data) => api.post('/simulations', data),
  getById: (id) => api.get(`/simulations/${id}`),
  updateResults: (id, data) => api.put(`/simulations/${id}/results`, data),
};

export const exports = {
  list: () => api.get('/exports'),
  create: (data) => api.post('/exports', data),
  download: (id) => api.get(`/exports/download/${id}`, { responseType: 'blob' }),
};

export const ai = {
  chat: (data) => api.post('/ai/chat', data),
  generateCAD: (data) => api.post('/ai/generate-cad', data),
  validate: (data) => api.post('/ai/validate', data),
  simulate: (data) => api.post('/ai/simulate', data),
  getHistory: () => api.get('/ai/history'),
  getSession: (sessionId) => api.get(`/ai/session/${sessionId}`),
  clearSession: (sessionId) => api.delete(`/ai/session/${sessionId}`),
};

export const admin = {
  getStats: () => api.get('/admin/stats'),
  getUsers: (params) => api.get('/admin/users', { params }),
  getAnalytics: () => api.get('/admin/analytics'),
  getHealth: () => api.get('/admin/health'),
};

export const user = {
  getDashboard: () => api.get('/users/dashboard'),
};

export default api;
