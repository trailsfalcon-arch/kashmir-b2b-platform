import api from './client';

export const createHotel = (data) => api.post('/hotels', data);
export const getMyHotel = () => api.get('/hotels/my-hotel');
export const updateHotel = (id, data) => api.patch(`/hotels/${id}`, data);
