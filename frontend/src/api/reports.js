import api from './client';

export const getDashboardSummary = () => api.get('/reports/dashboard-summary');

export const getOccupancyData = (startDate, endDate) =>
  api.get('/reports/occupancy', { params: { start_date: startDate, end_date: endDate } });

export const getRevenueData = (period = 'monthly', months = 6) =>
  api.get('/reports/revenue', { params: { period, months } });

export const getTopAgents = (sortBy = 'revenue', limit = 10) =>
  api.get('/reports/top-agents', { params: { sort_by: sortBy, limit } });

export const getRoomTypePerformance = () => api.get('/reports/room-type-performance');

export const getCancellationData = () => api.get('/reports/cancellations');
