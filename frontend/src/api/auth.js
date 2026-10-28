import api from './client';

export const login = (data) => api.post('/auth/login', data);
export const register = (data) => api.post('/auth/register', data);
export const getProfile = () => api.get('/auth/profile');
export const getInvite = (token) => api.get(`/auth/invite/${token}`);
export const acceptInvite = (token, data) => api.post(`/auth/invite/${token}/accept`, data);
export const forgotPassword = (email) => api.post('/auth/forgot-password', { email });
export const resetPassword = (token, password) => api.post(`/auth/reset-password/${token}`, { password });
