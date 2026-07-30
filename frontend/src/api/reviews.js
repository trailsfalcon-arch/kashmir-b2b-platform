import api from './client';

// Submit a review for a completed booking
export const submitReview = (data) => api.post('/reviews', data);

// Get all reviews submitted by the current agent
export const getMyReviews = () => api.get('/reviews/my-reviews');

// Get reviews for a specific hotel (visible to agents)
export const getHotelReviews = (hotelId) => api.get(`/reviews/hotel/${hotelId}`);
