import axios from 'axios';

export const TOKEN_KEY = 'hirehub_token';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    // Expired/invalid session on a protected request -> tell AuthContext to log out
    if (err.response?.status === 401 && localStorage.getItem(TOKEN_KEY) && !err.config.url.includes('/auth/login')) {
      window.dispatchEvent(new Event('hirehub:unauthorized'));
    }
    return Promise.reject(err);
  }
);

export const getErrorMessage = (err) =>
  err.response?.data?.message ||
  (err.request ? 'Cannot reach the server. Check your connection and try again.' : 'Something went wrong.');

export const getFieldErrors = (err) =>
  Object.fromEntries((err.response?.data?.errors || []).map((e) => [e.field, e.message]));

export default api;
