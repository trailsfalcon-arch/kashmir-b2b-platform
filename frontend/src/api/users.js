import api from './client';

// Get current user profile
export const getMe = () => api.get('/users/me');

// Get all verified agents (for hotel preferred agents dropdown)
export const getVerifiedAgents = () => api.get('/users/agents');

// Update user
export const updateUser = (id, data) => api.patch(`/users/${id}`, data);

// Change password
export const changePassword = (data) => api.post('/users/change-password', data);