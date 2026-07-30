import api from './client';

export const bulkCreateRates = (data) => api.post('/room-type-rates/bulk', data);
export const getMyRateCards = (rateType) => api.get('/room-type-rates/my-rates', { params: rateType ? { rate_type: rateType } : {} });
export const getRatesForRoomType = (roomTypeId, rateType) => api.get(`/room-type-rates/room-type/${roomTypeId}`, { params: rateType ? { rate_type: rateType } : {} });
export const updateRateCard = (id, data) => api.patch(`/room-type-rates/${id}`, data);
export const deleteRateCard = (id) => api.delete(`/room-type-rates/${id}`);
