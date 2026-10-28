// ═══════════════════════════════════════════════════
// HOTEL CLASSIFICATION & AMENITIES CONFIG
// Used by: HotelProfilePage, Scoring Engine, Admin
//
// TWO COMPLETELY SEPARATE CLASSIFICATION SYSTEMS:
//
// TRACK 1 — MARKET TIER (platform's own grading)
//   Budget / Standard / Deluxe / Premium / Luxury
//   Driven by platform score. What agents use to filter.
//   NOT government-defined.
//
// TRACK 2 — HRACC CLASSIFICATION (official MoT India)
//   1★ / 2★ / 3★ / 4★ / 5★ / 5★ Deluxe ONLY
//   "3 Star Deluxe" and "4 Star Deluxe" are NOT official.
//   Heritage Basic/Classic/Grand = separate official scheme.
// ═══════════════════════════════════════════════════

export const ACCOMMODATION_TYPES = [
  { value: 'hotel',      label: 'Hotel',            description: 'Standard hotel property' },
  { value: 'resort',     label: 'Resort',           description: 'Full-service resort with leisure facilities' },
  { value: 'houseboat',  label: 'Houseboat',        description: 'Traditional Dal Lake or river houseboat' },
  { value: 'camp',       label: 'Camp / Glamping',  description: 'Tented camp, glamping or eco-camp' },
  { value: 'guesthouse', label: 'Guesthouse',       description: 'Smaller, family-run guesthouse' },
  { value: 'homestay',   label: 'Homestay',         description: 'Stay in a local family home' },
  { value: 'villa',      label: 'Villa',            description: 'Private villa or vacation rental' },
  { value: 'heritage',   label: 'Heritage Property', description: 'Historic palace, haveli or heritage building' },
  { value: 'boutique',   label: 'Boutique Property', description: 'Unique, design-led intimate property' },
  { value: 'hostel',     label: 'Hostel',           description: 'Budget shared accommodation' },
];

export function getAccommodationTypeInfo(value) {
  return ACCOMMODATION_TYPES.find(t => t.value === value) || null;
}

// ═══════════════════════════════════════════════════
// TRACK 1: MARKET CATEGORIES (platform's own tier system)
// ═══════════════════════════════════════════════════
// Tier ladder: each step gets richer, and every pair stays distinguishable.
// sand -> chinar green -> navy -> wine -> gold. All foregrounds pass 4.5:1 on their backgrounds.
export const MARKET_CATEGORIES = [
  { value: 'budget',   label: 'Budget',   color: '#6e675f', bg: '#f5f1e8', description: 'Basic, affordable accommodation' },
  { value: 'standard', label: 'Standard', color: '#2d6a4f', bg: '#edf7f2', description: 'Comfortable rooms with essential amenities' },
  { value: 'deluxe',   label: 'Deluxe',   color: '#1d3e66', bg: '#e2eaf4', description: 'Well-appointed rooms with good services' },
  { value: 'premium',  label: 'Premium',  color: '#7a2336', bg: '#f8e8eb', description: 'Superior facilities and full-service dining' },
  { value: 'luxury',   label: 'Luxury',   color: '#8a6520', bg: '#f6ecd6', description: 'Top-tier facilities, spa, pool, fine dining' },
];

export function getMarketCategoryInfo(value) {
  return MARKET_CATEGORIES.find(c => c.value === value) || null;
}

// ═══════════════════════════════════════════════════
// TRACK 2: HRACC CLASSIFICATION (official MoT India only)
// ❌ three_star_deluxe — REMOVED (not official)
// ❌ four_star_deluxe  — REMOVED (not official)
// ❌ boutique          — REMOVED (accommodation type, not HRACC)
// ═══════════════════════════════════════════════════
export const HOTEL_CATEGORIES = [
  { value: 'one_star',         label: '1 Star',            simplified: 'budget',   stars: 1 },
  { value: 'two_star',         label: '2 Star',            simplified: 'standard', stars: 2 },
  { value: 'three_star',       label: '3 Star',            simplified: 'deluxe',   stars: 3 },
  { value: 'four_star',        label: '4 Star',            simplified: 'premium',  stars: 4 },
  { value: 'five_star',        label: '5 Star',            simplified: 'luxury',   stars: 5 },
  { value: 'five_star_deluxe', label: '5 Star Deluxe',     simplified: 'luxury',   stars: 5 },
  { value: 'heritage_basic',   label: 'Heritage (Basic)',  simplified: 'standard', stars: 3 },
  { value: 'heritage_classic', label: 'Heritage (Classic)',simplified: 'premium',  stars: 4 },
  { value: 'heritage_grand',   label: 'Heritage (Grand)',  simplified: 'luxury',   stars: 5 },
];

export function getCategoryLabel(categoryValue) {
  const cat = HOTEL_CATEGORIES.find(c => c.value === categoryValue);
  return cat ? cat.label : 'Unrated';
}

export function getSimplifiedFromCategory(categoryValue) {
  const cat = HOTEL_CATEGORIES.find(c => c.value === categoryValue);
  return cat ? cat.simplified : 'budget';
}

export const SIMPLIFIED_CATEGORIES = {
  budget:   { label: 'Budget',   color: '#6b7280', bg: '#f3f4f6' },
  standard: { label: 'Standard', color: '#92400e', bg: '#fef3c7' },
  deluxe:   { label: 'Deluxe',   color: '#1e40af', bg: '#dbeafe' },
  premium:  { label: 'Premium',  color: '#5b21b6', bg: '#ede9fe' },
  luxury:   { label: 'Luxury',   color: '#b45309', bg: '#fef3c7' },
  heritage: { label: 'Heritage', color: '#065f46', bg: '#d1fae5' },
};

export const LICENSE_FIELDS = [
  { id: 'trade_license',       label: 'Trade License to Operate as Hotel',          mandatory_future: true },
  { id: 'fire_noc',            label: 'NOC from Fire Department',                   mandatory_future: true },
  { id: 'health_noc',          label: 'Health NOC (Municipal Health Officer)',       mandatory_future: true },
  { id: 'police_noc',          label: 'NOC from Police Department',                 mandatory_future: false },
  { id: 'pollution_consent',   label: 'Consent from State Pollution Control Board', mandatory_future: true },
  { id: 'building_approval',   label: 'Building Plans Approved by Competent Authority', mandatory_future: false },
  { id: 'occupancy_certificate',label: 'Occupancy Certificate',                     mandatory_future: false },
  { id: 'bar_license',         label: 'Bar License (if applicable)',                mandatory_future: false },
  { id: 'fssai_license',       label: 'FSSAI Food License',                        mandatory_future: true },
  { id: 'gst_registration',    label: 'GST Registration',                           mandatory_future: true },
];

export const AMENITY_CATEGORIES = [
  {
    id: 'room', label: 'Room Amenities', weight: 0.22,
    items: [
      { id: 'ac',          label: 'Air Conditioning',    score: 3 },
      { id: 'wifi',        label: 'In-room WiFi',         score: 2 },
      { id: 'tv',          label: 'Television',           score: 1 },
      { id: 'minibar',     label: 'Mini Bar / Fridge',    score: 2 },
      { id: 'safe',        label: 'In-room Safe',         score: 2 },
      { id: 'kettle',      label: 'Electric Kettle',      score: 1 },
      { id: 'iron',        label: 'Iron & Ironing Board', score: 1 },
      { id: 'hairdryer',   label: 'Hair Dryer',           score: 1 },
      { id: 'bathtub',     label: 'Bathtub',              score: 2 },
      { id: 'balcony',     label: 'Private Balcony',      score: 2 },
      { id: 'workspace',   label: 'Work Desk',            score: 1 },
      { id: 'intercom',    label: 'Intercom / Phone',     score: 1 },
      { id: 'room_heater', label: 'Room Heater',          score: 2 },
      { id: 'hot_water',   label: '24/7 Hot Water',       score: 2 },
      { id: 'toiletries',  label: 'Premium Toiletries',   score: 1 },
    ],
  },
  {
    id: 'dining', label: 'Dining & Food', weight: 0.13,
    items: [
      { id: 'restaurant',         label: 'In-house Restaurant',     score: 4 },
      { id: 'multi_cuisine',      label: 'Multi-cuisine Menu',      score: 2 },
      { id: 'room_service',       label: 'Room Service',            score: 3 },
      { id: 'room_service_24h',   label: '24-hour Room Service',    score: 2 },
      { id: 'bar',                label: 'Bar / Lounge',            score: 2 },
      { id: 'breakfast_included', label: 'Complimentary Breakfast', score: 2 },
      { id: 'coffee_shop',        label: 'Coffee Shop / Café',      score: 1 },
      { id: 'banquet',            label: 'Banquet Hall',            score: 2 },
      { id: 'outdoor_dining',     label: 'Outdoor / Garden Dining', score: 1 },
    ],
  },
  {
    id: 'recreation', label: 'Recreation & Wellness', weight: 0.12,
    items: [
      { id: 'pool',      label: 'Swimming Pool',          score: 4 },
      { id: 'spa',       label: 'Spa & Massage',          score: 3 },
      { id: 'gym',       label: 'Fitness Center / Gym',   score: 3 },
      { id: 'garden',    label: 'Garden / Lawn',          score: 2 },
      { id: 'kids_play', label: "Children's Play Area",   score: 1 },
      { id: 'game_room', label: 'Indoor Games Room',      score: 1 },
      { id: 'bonfire',   label: 'Bonfire Area',           score: 1 },
      { id: 'library',   label: 'Library / Reading Lounge', score: 1 },
      { id: 'yoga',      label: 'Yoga / Meditation Space',score: 1 },
    ],
  },
  {
    id: 'services', label: 'Business & Services', weight: 0.13,
    items: [
      { id: 'front_desk_24h',   label: '24-hour Front Desk',           score: 4 },
      { id: 'concierge',        label: 'Concierge Service',            score: 2 },
      { id: 'conference',       label: 'Conference / Meeting Room',    score: 3 },
      { id: 'laundry',          label: 'Laundry Service',              score: 2 },
      { id: 'dry_cleaning',     label: 'Dry Cleaning',                 score: 1 },
      { id: 'travel_desk',      label: 'Travel Desk / Tour Assistance',score: 2 },
      { id: 'car_rental',       label: 'Car Rental / Taxi Service',    score: 1 },
      { id: 'currency_exchange',label: 'Currency Exchange',            score: 1 },
      { id: 'doctor_on_call',   label: 'Doctor on Call',               score: 2 },
      { id: 'luggage_storage',  label: 'Luggage Storage',              score: 1 },
      { id: 'porter',           label: 'Bell Boy / Porter',            score: 1 },
    ],
  },
  {
    id: 'safety', label: 'Safety & Security', weight: 0.10,
    items: [
      { id: 'cctv',           label: 'CCTV Surveillance',           score: 3 },
      { id: 'fire_safety',    label: 'Fire Safety / Extinguishers',  score: 4 },
      { id: 'security_guard', label: 'Security Guard',              score: 2 },
      { id: 'first_aid',      label: 'First Aid Kit',               score: 2 },
      { id: 'smoke_detector', label: 'Smoke Detectors',             score: 2 },
      { id: 'safe_deposit',   label: 'Safe Deposit Box (Reception)',score: 1 },
      { id: 'key_card',       label: 'Key Card Access',             score: 2 },
    ],
  },
  {
    id: 'accessibility', label: 'Accessibility', weight: 0.08,
    items: [
      { id: 'lift',                label: 'Elevator / Lift',           score: 4 },
      { id: 'wheelchair',          label: 'Wheelchair Accessible',     score: 3 },
      { id: 'ramp',                label: 'Ramp Access',               score: 2 },
      { id: 'accessible_rooms',    label: 'Accessible Rooms Available',score: 3 },
      { id: 'accessible_bathroom', label: 'Accessible Bathrooms',      score: 2 },
      { id: 'braille_signage',     label: 'Braille Signage',           score: 1 },
    ],
  },
  {
    id: 'parking', label: 'Parking & Transport', weight: 0.05,
    items: [
      { id: 'free_parking',     label: 'Free Parking',              score: 3 },
      { id: 'valet_parking',    label: 'Valet Parking',             score: 2 },
      { id: 'covered_parking',  label: 'Covered Parking',           score: 2 },
      { id: 'ev_charging',      label: 'EV Charging Station',       score: 1 },
      { id: 'airport_transfer', label: 'Airport / Station Transfer',score: 2 },
    ],
  },
  {
    id: 'eco', label: 'Sustainability', weight: 0.07,
    items: [
      { id: 'solar',            label: 'Solar Energy',                     score: 2 },
      { id: 'rainwater',        label: 'Rainwater Harvesting',             score: 2 },
      { id: 'waste_management', label: 'Waste Management / Recycling',     score: 2 },
      { id: 'stp',              label: 'Sewage Treatment Plant',           score: 3 },
      { id: 'organic_food',     label: 'Organic / Local Food Sourcing',    score: 1 },
      { id: 'no_plastic',       label: 'Plastic-free / Minimal Plastic',   score: 1 },
      { id: 'cfc_free',         label: 'CFC-free Refrigeration & AC',      score: 2 },
      { id: 'energy_saving',    label: 'Energy-saving Lighting (LED/CFL)', score: 1 },
    ],
  },
];

// ═══════════════════════════════════════════════════
// SCORING ENGINE
// ═══════════════════════════════════════════════════
export function calculatePlatformScore(hotel) {
  const breakdown = {};
  let totalWeightedScore = 0;
  const amenities = hotel.amenities_structured || {};

  for (const category of AMENITY_CATEGORIES) {
    const selected = amenities[category.id] || [];
    const maxScore = category.items.reduce((sum, item) => sum + item.score, 0);
    const earnedScore = category.items.filter(item => selected.includes(item.id)).reduce((sum, item) => sum + item.score, 0);
    const categoryScore = maxScore > 0 ? (earnedScore / maxScore) * 5 : 0;
    breakdown[category.id] = Math.round(categoryScore * 10) / 10;
    totalWeightedScore += categoryScore * category.weight;
  }

  let scaleScore = 0;
  const rooms = Number(hotel.total_rooms) || 0;
  if (rooms >= 50) scaleScore = 5;
  else if (rooms >= 30) scaleScore = 4;
  else if (rooms >= 20) scaleScore = 3;
  else if (rooms >= 10) scaleScore = 2;
  else if (rooms > 0) scaleScore = 1;
  breakdown.scale = scaleScore;

  const checks = [
    rooms > 0, hotel.total_floors > 0,
    hotel.description && hotel.description.length > 50,
    hotel.contact_phone, hotel.contact_email, hotel.address,
    hotel.check_in_time && hotel.check_out_time, hotel.cancellation_policy,
    (hotel.images && hotel.images.length > 0) || hotel.cover_image_url,
  ];
  const completeness = checks.filter(Boolean).length / checks.length;
  breakdown.completeness = Math.round(completeness * 5 * 10) / 10;

  const finalScore = (totalWeightedScore * 0.80) + (scaleScore * 0.10) + (completeness * 5 * 0.10);
  const clamped = Math.min(5.0, Math.max(0, Math.round(finalScore * 10) / 10));
  return { score: clamped, breakdown, total_amenities: Object.values(amenities).flat().length, assessed_at: new Date().toISOString() };
}

// ═══════════════════════════════════════════════════
// TRACK 1: Platform Score → Market Tier
// Returns market tier values — NOT HRACC stars.
// This is what the gauge and "Platform suggests" display.
// ═══════════════════════════════════════════════════

/** Score → market tier: 'unrated'|'budget'|'standard'|'deluxe'|'premium'|'luxury' */
export function getSuggestedMarketTier(score) {
  if (score >= 4.2) return 'luxury';
  if (score >= 3.2) return 'premium';
  if (score >= 2.2) return 'deluxe';
  if (score >= 1.2) return 'standard';
  if (score >= 0.5) return 'budget';
  return 'unrated';
}

/** Display label for a market tier value */
export function getMarketTierLabel(tier) {
  if (!tier || tier === 'unrated') return 'Unrated';
  const cat = MARKET_CATEGORIES.find(c => c.value === tier);
  return cat ? cat.label : 'Unrated';
}

// Backward compatibility — these now return market tier values
export function getSuggestedFullCategory(score) { return getSuggestedMarketTier(score); }
export function getSuggestedCategory(score) { return getSuggestedMarketTier(score); }

// ═══════════════════════════════════════════════════
// TRACK 2: Official HRACC Level Progression
// Only MoT India official categories.
// ❌ three_star_deluxe REMOVED
// ❌ four_star_deluxe REMOVED
// ═══════════════════════════════════════════════════
const HRACC_LEVEL_ORDER = [
  'one_star', 'two_star', 'three_star', 'four_star', 'five_star', 'five_star_deluxe',
];

export function getNextHraccLevel(currentCategory) {
  if (!currentCategory || currentCategory === 'unrated') return 'one_star';
  const normalized = currentCategory === 'heritage_basic' ? 'three_star'
    : currentCategory === 'heritage_classic' ? 'four_star'
    : currentCategory === 'heritage_grand' ? 'five_star'
    : currentCategory;
  const idx = HRACC_LEVEL_ORDER.indexOf(normalized);
  if (idx === -1 || idx === HRACC_LEVEL_ORDER.length - 1) return null;
  return HRACC_LEVEL_ORDER[idx + 1];
}

export function getQualifiedHraccLevel(amenitiesStructured, totalRooms) {
  const levels = ['five_star_deluxe', 'five_star', 'four_star', 'three_star', 'two_star', 'one_star'];
  for (const level of levels) {
    let reqs = CATEGORY_REQUIREMENTS[level];
    if (typeof reqs === 'string') reqs = CATEGORY_REQUIREMENTS[reqs];
    if (!reqs) continue;
    let allMet = true;
    for (const [catId, requiredIds] of Object.entries(reqs.required || {})) {
      const selected = (amenitiesStructured || {})[catId] || [];
      for (const id of requiredIds) { if (!selected.includes(id)) { allMet = false; break; } }
      if (!allMet) break;
    }
    if (allMet && reqs.min_rooms && totalRooms && Number(totalRooms) < reqs.min_rooms) allMet = false;
    if (allMet) return level;
  }
  return 'unrated';
}

export function validateCategoryAmenities(category, amenitiesStructured, totalRooms) {
  if (!category || category === 'unrated') {
    return { valid: true, missing_required: [], missing_recommended: [], percentage: 100, warnings: [] };
  }
  let reqs = CATEGORY_REQUIREMENTS[category];
  if (typeof reqs === 'string') reqs = CATEGORY_REQUIREMENTS[reqs];
  if (!reqs) return { valid: true, missing_required: [], missing_recommended: [], percentage: 100, warnings: [] };

  const amenities = amenitiesStructured || {};
  const warnings = [], missingRequired = [], missingRecommended = [];
  let totalRequired = 0, metRequired = 0;

  for (const [catId, requiredIds] of Object.entries(reqs.required || {})) {
    const selected = amenities[catId] || [];
    for (const id of requiredIds) {
      totalRequired++;
      if (selected.includes(id)) { metRequired++; }
      else {
        const amenityCat = AMENITY_CATEGORIES.find(c => c.id === catId);
        const amenityItem = amenityCat?.items.find(i => i.id === id);
        missingRequired.push({ category: catId, categoryLabel: amenityCat?.label || catId, id, label: amenityItem?.label || id });
      }
    }
  }
  for (const [catId, recommendedIds] of Object.entries(reqs.recommended || {})) {
    const selected = amenities[catId] || [];
    for (const id of recommendedIds) {
      if (!selected.includes(id)) {
        const amenityCat = AMENITY_CATEGORIES.find(c => c.id === catId);
        const amenityItem = amenityCat?.items.find(i => i.id === id);
        missingRecommended.push({ category: catId, categoryLabel: amenityCat?.label || catId, id, label: amenityItem?.label || id });
      }
    }
  }
  if (reqs.min_rooms && totalRooms && Number(totalRooms) < reqs.min_rooms) {
    warnings.push(`This category requires a minimum of ${reqs.min_rooms} rooms. You have ${totalRooms}.`);
  }
  const percentage = totalRequired > 0 ? Math.round((metRequired / totalRequired) * 100) : 100;
  const valid = missingRequired.length === 0 && warnings.length === 0;
  if (missingRequired.length > 0) warnings.unshift(`Missing ${missingRequired.length} required amenities for ${getCategoryLabel(category)} classification.`);
  return { valid, missing_required: missingRequired, missing_recommended: missingRecommended, percentage, warnings };
}

// ═══════════════════════════════════════════════════
// HRACC AMENITY REQUIREMENTS
// Official MoT India categories only.
// ═══════════════════════════════════════════════════
export const CATEGORY_REQUIREMENTS = {
  one_star: {
    required: { room: ['hot_water'], safety: ['fire_safety'] },
    recommended: { room: ['tv', 'room_heater'], services: ['front_desk_24h'] },
    min_rooms: 10,
  },
  two_star: {
    required: { room: ['hot_water', 'tv', 'room_heater'], services: ['front_desk_24h'], safety: ['fire_safety', 'first_aid'] },
    recommended: { room: ['ac', 'wifi', 'intercom'], dining: ['restaurant'], services: ['laundry'] },
    min_rooms: 10,
  },
  three_star: {
    required: {
      room: ['ac', 'wifi', 'tv', 'hot_water', 'room_heater', 'intercom'],
      dining: ['restaurant', 'room_service'],
      services: ['front_desk_24h', 'laundry'],
      safety: ['fire_safety', 'first_aid', 'cctv'],
      accessibility: ['lift'],
    },
    recommended: {
      room: ['kettle', 'workspace', 'toiletries'],
      dining: ['breakfast_included'],
      services: ['travel_desk', 'luggage_storage'],
      safety: ['smoke_detector'],
      parking: ['free_parking'],
    },
    min_rooms: 10,
  },
  four_star: {
    required: {
      room: ['ac', 'wifi', 'tv', 'hot_water', 'room_heater', 'minibar', 'safe', 'intercom', 'kettle', 'hairdryer', 'toiletries'],
      dining: ['restaurant', 'room_service', 'multi_cuisine'],
      recreation: ['gym'],
      services: ['front_desk_24h', 'laundry', 'concierge', 'travel_desk', 'luggage_storage'],
      safety: ['fire_safety', 'first_aid', 'cctv', 'smoke_detector', 'security_guard'],
      accessibility: ['lift', 'wheelchair'],
    },
    recommended: {
      room: ['bathtub', 'workspace', 'balcony'],
      dining: ['room_service_24h', 'bar', 'breakfast_included'],
      recreation: ['spa', 'pool', 'garden'],
      services: ['conference', 'doctor_on_call', 'porter', 'dry_cleaning'],
      parking: ['free_parking', 'valet_parking'],
      eco: ['waste_management'],
    },
    min_rooms: 20,
  },
  five_star: {
    required: {
      room: ['ac', 'wifi', 'tv', 'hot_water', 'room_heater', 'minibar', 'safe', 'intercom', 'kettle', 'hairdryer', 'toiletries', 'bathtub', 'workspace', 'iron'],
      dining: ['restaurant', 'room_service', 'multi_cuisine', 'room_service_24h', 'bar'],
      recreation: ['gym', 'spa', 'pool', 'garden'],
      services: ['front_desk_24h', 'laundry', 'concierge', 'travel_desk', 'luggage_storage', 'conference', 'doctor_on_call', 'porter', 'dry_cleaning'],
      safety: ['fire_safety', 'first_aid', 'cctv', 'smoke_detector', 'security_guard', 'key_card', 'safe_deposit'],
      accessibility: ['lift', 'wheelchair', 'ramp', 'accessible_rooms'],
      parking: ['free_parking', 'valet_parking'],
    },
    recommended: {
      room: ['balcony'],
      dining: ['breakfast_included', 'banquet', 'coffee_shop', 'outdoor_dining'],
      recreation: ['kids_play', 'library', 'yoga'],
      services: ['car_rental', 'currency_exchange'],
      parking: ['covered_parking'],
      eco: ['waste_management', 'energy_saving', 'stp'],
    },
    min_rooms: 30,
  },
  five_star_deluxe: {
    required: {
      room: ['ac', 'wifi', 'tv', 'hot_water', 'room_heater', 'minibar', 'safe', 'intercom', 'kettle', 'hairdryer', 'toiletries', 'bathtub', 'workspace', 'iron', 'balcony'],
      dining: ['restaurant', 'room_service', 'multi_cuisine', 'room_service_24h', 'bar', 'breakfast_included', 'banquet'],
      recreation: ['gym', 'spa', 'pool', 'garden'],
      services: ['front_desk_24h', 'laundry', 'concierge', 'travel_desk', 'luggage_storage', 'conference', 'doctor_on_call', 'porter', 'dry_cleaning', 'car_rental', 'currency_exchange'],
      safety: ['fire_safety', 'first_aid', 'cctv', 'smoke_detector', 'security_guard', 'key_card', 'safe_deposit'],
      accessibility: ['lift', 'wheelchair', 'ramp', 'accessible_rooms', 'accessible_bathroom'],
      parking: ['free_parking', 'valet_parking', 'covered_parking'],
      eco: ['waste_management', 'energy_saving'],
    },
    recommended: {
      dining: ['coffee_shop', 'outdoor_dining'],
      recreation: ['kids_play', 'bonfire', 'library', 'yoga', 'game_room'],
      eco: ['solar', 'rainwater', 'stp', 'organic_food', 'no_plastic', 'cfc_free'],
    },
    min_rooms: 40,
  },
  // Heritage — separate official MoT scheme, map to nearest star for amenity checking
  heritage_basic:   'three_star',
  heritage_classic: 'four_star',
  heritage_grand:   'five_star',
  unrated: null,
};
