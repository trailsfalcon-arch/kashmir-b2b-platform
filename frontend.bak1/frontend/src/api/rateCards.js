import api from './client';

export const bulkCreateRates = (data) => api.post('/room-type-rates/bulk', data);
export const getMyRateCards = () => api.get('/room-type-rates/my-rates');
export const getRatesForRoomType = (roomTypeId) => api.get(`/room-type-rates/room-type/${roomTypeId}`);
export const updateRateCard = (id, data) => api.patch(`/room-type-rates/${id}`, data);
export const deleteRateCard = (id) => api.delete(`/room-type-rates/${id}`);
