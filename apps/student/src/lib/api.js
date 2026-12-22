import axios from 'axios';

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5001';

const api = axios.create({ baseURL: BASE_URL, timeout: 30000 });

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('accessToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => {
    if (res.data?.accessToken && typeof window !== 'undefined') {
      localStorage.setItem('accessToken', res.data.accessToken);
    }
    return res;
  },
  (err) => {
    const status = err?.response?.status;
    if (status === 401 && typeof window !== 'undefined') {
      const path = window.location.pathname;
      if (!path.includes('/login') && !path.includes('/take-test')) {
        localStorage.clear();
        window.location.href = '/';
      }
    }
    const msg = err?.response?.data?.message || err?.message || 'Xato yuz berdi';
    return Promise.reject(new Error(Array.isArray(msg) ? msg[0] : msg));
  },
);

export default api;
