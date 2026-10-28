import api from './client';

// Dashboard
export const getDashboardStats = () => api.get('/admin/dashboard');

// Agents
export const listAgents = (params) => api.get('/admin/agents', { params });
export const getAgentDetail = (id) => api.get(`/admin/agents/${id}`);
export const approveAgent = (id, notes) => api.patch(`/admin/agents/${id}/approve`, { notes });
export const rejectAgent = (id, reason) => api.patch(`/admin/agents/${id}/reject`, { reason });
export const setAgentTier = (id, agent_type) => api.patch(`/admin/agents/${id}/tier`, { agent_type });
export const toggleAgentActive = (id) => api.patch(`/admin/agents/${id}/toggle-active`);

// Hotels (properties)
export const listHotels = (params) => api.get('/admin/hotels', { params });
export const getHotelDetail = (id) => api.get(`/admin/hotels/${id}`);
export const toggleHotelStatus = (id) => api.patch(`/admin/hotels/${id}/toggle-status`);
export const lockHotelCategory = (id, category) => api.patch(`/admin/hotels/${id}/lock-category`, { category });

// ── Hotel badge management ──
// Portal Choice — admin curated (is_featured)
export const togglePortalChoice = (id) => api.patch(`/admin/hotels/${id}/toggle-featured`);
// Agents Choice — trusted by agents (agents_choice)
export const toggleAgentsChoice = (id) => api.patch(`/admin/hotels/${id}/toggle-agents-choice`);

// Hotel Users (signups/approvals)
export const listHotelUsers = (params) => api.get('/admin/hotel-users', { params });
export const approveHotelUser = (id) => api.patch(`/admin/hotel-users/${id}/approve`);
export const rejectHotelUser = (id, reason) => api.patch(`/admin/hotel-users/${id}/reject`, { reason });

// Category Upgrade Requests
export const listUpgradeRequests = (params) => api.get('/admin/upgrade-requests', { params });
export const approveUpgradeRequest = (id, notes) => api.patch(`/admin/upgrade-requests/${id}/approve`, { notes });
export const rejectUpgradeRequest = (id, reason) => api.patch(`/admin/upgrade-requests/${id}/reject`, { reason });

// Bookings
export const listBookings = (params) => api.get('/admin/bookings', { params });

export const inviteHotel = (data) => api.post('/admin/invites', data);
export const listInvites = (params) => api.get('/admin/invites', { params });
export const resendInvite = (userId) => api.post(`/admin/invites/${userId}/resend`);
export const revokeInvite = (userId) => api.patch(`/admin/invites/${userId}/revoke`);
export const getAgentLeaderboard = (params) => api.get('/admin/leaderboard/agents', { params });
export const getSettings = () => api.get('/settings');
export const updateSetting = (key, value) => api.patch(`/settings/${key}`, { value });
