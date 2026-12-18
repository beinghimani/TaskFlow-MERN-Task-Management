import axios from 'axios';

export const TOKEN_KEY = 'taskflow_token';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || '';
    if (error.response?.status === 401 && !url.startsWith('/auth/')) {
      localStorage.removeItem(TOKEN_KEY);
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }
    return Promise.reject(error);
  }
);

export function getErrorMessage(error, fallback = 'Something went wrong') {
  return error?.response?.data?.message || error?.message || fallback;
}

export function registerUser(payload) {
  return api.post('/auth/register', payload).then((res) => res.data);
}

export function loginUser(payload) {
  return api.post('/auth/login', payload).then((res) => res.data);
}

export function getTasks() {
  return api.get('/tasks').then((res) => res.data);
}

export function createTask(payload) {
  return api.post('/tasks', payload).then((res) => res.data);
}

export function updateTask(id, payload) {
  return api.put(`/tasks/${id}`, payload).then((res) => res.data);
}

export function deleteTask(id) {
  return api.delete(`/tasks/${id}`).then((res) => res.data);
}

export default api;
