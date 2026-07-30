import api from './client';

export const createRoomType = (data) => api.post('/room-types', data);
export const getRoomTypes = (hotelId) => api.get(`/room-types/hotel/${hotelId}`);
export const updateRoomType = (id, data) => api.patch(`/room-types/${id}`, data);
export const deleteRoomType = (id) => api.delete(`/room-types/${id}`);
