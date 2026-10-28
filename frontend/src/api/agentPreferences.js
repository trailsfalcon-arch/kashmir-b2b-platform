import api from './client';

export const addPreferredHotel = (data) => api.post('/agent-preferences/preferred-hotels', data);
export const getPreferredHotels = (params) => api.get('/agent-preferences/preferred-hotels', { params });
export const updatePreferredHotel = (hotelId, data) => api.patch(`/agent-preferences/preferred-hotels/${hotelId}`, data);
export const removePreferredHotel = (hotelId) => api.delete(`/agent-preferences/preferred-hotels/${hotelId}`);
