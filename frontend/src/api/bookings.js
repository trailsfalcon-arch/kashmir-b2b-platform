import api from './client';

export const getHotelBookings = (status) =>
  api.get('/bookings/hotel-bookings', { params: status ? { status } : {} });
export const confirmBooking = (id, data) => api.patch(`/bookings/${id}/hotel-confirm`, data);
export const cancelBooking = (id, data) => api.patch(`/bookings/${id}/cancel`, data);
export const checkIn = (id) => api.patch(`/bookings/${id}/check-in`);
export const checkOut = (id) => api.patch(`/bookings/${id}/check-out`);
export const markNoShow = (id) => api.patch(`/bookings/${id}/no-show`);
