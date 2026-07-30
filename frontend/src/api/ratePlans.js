import api from './client';

export const createRatePlan = (data) => api.post('/rate-plans', data);
export const getMyRatePlans = () => api.get('/rate-plans/my-rate-plans');
export const updateRatePlan = (id, data) => api.patch(`/rate-plans/${id}`, data);
export const deleteRatePlan = (id) => api.delete(`/rate-plans/${id}`);
