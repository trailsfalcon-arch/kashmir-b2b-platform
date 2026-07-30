import api from './client';

export const createHotel = (data) => api.post('/hotels', data);
export const getMyHotel = () => api.get('/hotels/my-hotel');
export const updateHotel = (id, data) => api.patch(`/hotels/${id}`, data);
export const changePassword = (data) => api.post('/users/change-password', data);

// Category upgrade requests
export const requestCategoryUpgrade = (data) => api.post('/hotels/my-hotel/upgrade-request', data);
export const getMyUpgradeRequests = () => api.get('/hotels/my-hotel/upgrade-requests');
