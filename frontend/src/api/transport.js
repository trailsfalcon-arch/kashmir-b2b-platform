import api from './client';

export const createVehicle = (data) => api.post('/transport/vehicles', data);
export const myVehicles = () => api.get('/transport/vehicles/mine');
export const updateVehicle = (id, data) => api.patch(`/transport/vehicles/${id}`, data);
export const setVehicleAvailability = (id, data) => api.patch(`/transport/vehicles/${id}/availability`, data);
export const removeVehicle = (id) => api.delete(`/transport/vehicles/${id}`);

export const createRoute = (data) => api.post('/transport/routes', data);
export const myRoutes = () => api.get('/transport/routes/mine');
export const updateRoute = (id, data) => api.patch(`/transport/routes/${id}`, data);
export const removeRoute = (id) => api.delete(`/transport/routes/${id}`);

export const searchTransport = (params) => api.get('/transport/search', { params });
export const requestTransport = (data) => api.post('/transport/bookings', data);
export const myTransportBookings = (params) => api.get('/transport/bookings/mine', { params });
export const incomingTransportBookings = (params) => api.get('/transport/bookings/incoming', { params });
export const acceptTransport = (id, data) => api.patch(`/transport/bookings/${id}/accept`, data);
export const declineTransport = (id, data) => api.patch(`/transport/bookings/${id}/decline`, data);
export const completeTransport = (id) => api.patch(`/transport/bookings/${id}/complete`);
export const cancelTransport = (id, data) => api.patch(`/transport/bookings/${id}/cancel`, data);
