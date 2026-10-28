// ══════════════════════════════════════════════════════════
// PLATFORM CONFIG — Single source of truth
// Change brand name, colors, regions here. Entire app updates.
// ══════════════════════════════════════════════════════════

const platform = {
  // ── Brand (Zaal B2B Hospitality Exchange) ──
  name: 'Zaal',
  tagline: 'B2B Network. Kashmir. Connected.',
  subTagline: 'Hotels · Travel Agents · Connected',
  shortName: 'Zaal',
  domain: 'localhost:5173',

  // ── Role-specific messaging ──
  hotel: {
    portalName: 'Hotel Portal',
    loginHeading: 'Manage your property.',
    loginSubheading: 'Grow your business.',
    loginDescription: 'Set rates, manage inventory, receive bookings from verified travel agents — all in one place.',
    dashboardHome: '/hotel/dashboard',
    stats: [
      ['500+', 'Agents'],
      ['150+', 'Hotels'],
      ['10K+', 'Bookings'],
    ],
  },
  agent: {
    portalName: 'Agent Portal',
    loginHeading: 'Search. Book. Earn.',
    loginSubheading: 'Grow your agency.',
    loginDescription: 'Access verified hotels, real-time inventory, best rates, and instant booking confirmations across India.',
    dashboardHome: '/agent/dashboard',
    stats: [
      ['150+', 'Hotels'],
      ['Best', 'Rates'],
      ['Instant', 'Confirmation'],
    ],
  },
  admin: {
    portalName: 'Admin Panel',
    dashboardHome: '/admin/dashboard',
  },
  transporter: {
    portalName: 'Transport Portal',
    loginHeading: 'Fleet. Routes. Jobs.',
    loginSubheading: 'Run your vehicles.',
    loginDescription: 'Publish route rates, toggle availability, and accept jobs from verified travel agents.',
    dashboardHome: '/transport/dashboard',
    stats: [
      ['Live', 'Rates'],
      ['Daily', 'Toggle'],
      ['Direct', 'Jobs'],
    ],
  },

  // ── Regions (expand as you grow) ──
  regions: [
    { id: 'kashmir', name: 'Kashmir', cities: ['Srinagar', 'Gulmarg', 'Pahalgam', 'Sonmarg'] },
    { id: 'ladakh', name: 'Ladakh', cities: ['Leh', 'Nubra Valley', 'Pangong'] },
    { id: 'jammu', name: 'Jammu', cities: ['Jammu', 'Vaishno Devi', 'Patnitop'] },
    // Future:
    // { id: 'goa', name: 'Goa', cities: ['Panaji', 'Calangute', 'Palolem'] },
    // { id: 'rajasthan', name: 'Rajasthan', cities: ['Jaipur', 'Udaipur', 'Jodhpur'] },
  ],

  // ── All cities flattened (for search dropdowns) ──
  get allCities() {
    return this.regions.flatMap(r => r.cities);
  },

  // ── Currency ──
  currency: {
    code: 'INR',
    symbol: '₹',
    locale: 'en-IN',
  },

  // ── API ──
  apiPrefix: '/api',       // Future: '/api/v1'
  holdDurationMinutes: 120,

  // ── Feature flags ──
  features: {
    agentPortal: true,
    adminPortal: true,
    fileUpload: true,
    notifications: true,
    escrow: false,          // V2
    mobileApp: false,       // Planned
  },

  // ── Format helpers ──
  formatCurrency(amount) {
    return `${this.currency.symbol}${Number(amount).toLocaleString(this.currency.locale)}`;
  },

  formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString(this.currency.locale, { day: 'numeric', month: 'short', year: 'numeric' });
  },

  formatDateShort(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString(this.currency.locale, { day: 'numeric', month: 'short' });
  },
};

export default platform;
