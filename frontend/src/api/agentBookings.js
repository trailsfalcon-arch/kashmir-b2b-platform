import api from './client';

export const createBooking = (data) => api.post('/bookings', data);
export const getAgentBookings = (status) =>
  api.get('/bookings/my-bookings', { params: status ? { status } : {} });
export const confirmBookingByAgent = (id) => api.patch(`/bookings/${id}/confirm`);
export const releaseHold = (id) => api.delete(`/bookings/${id}/hold`);
export const getBookingById = (id) => api.get(`/bookings/${id}`);
export const cancelBooking = (id, data) => api.patch(`/bookings/${id}/cancel`, data);