import api from './client';

// Hotel submits a rating for an agent
export const submitAgentRating = (data) => api.post('/agent-ratings', data);

// Get trust score for an agent (hotels view this)
export const getAgentTrustScore = (agentId) => api.get(`/agent-ratings/agent/${agentId}/trust-score`);

// Check if a booking has already been rated
export const isBookingRated = (bookingId) => api.get(`/agent-ratings/booking/${bookingId}/rated`);

// Get all ratings this hotel has given
export const getMyAgentRatings = () => api.get('/agent-ratings/my-ratings');
