import api from './client';

// ── Availability search (used on SearchPage)
export const searchAvailability = (params) =>
  api.get('/inventory/availability', { params });

// ── Hotel discovery feed (used on AgentDashboard)
// Returns: portal_choice, top_rated, hracc_rated,
//          houseboats, resorts_and_camps, recently_added
export const discoverHotels = () =>
  api.get('/hotels/discover');
