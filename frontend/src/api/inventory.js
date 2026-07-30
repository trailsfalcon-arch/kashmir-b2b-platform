import api from './client';

export const setInventory = (data) => api.post('/inventory', data);
export const checkAvailability = (params) => api.get('/inventory/check', { params });
export const getInventoryCalendar = (params) => api.get('/inventory/calendar', { params });
