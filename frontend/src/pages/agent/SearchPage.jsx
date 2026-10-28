import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { searchAvailability } from '../../api/search';
import { addPreferredHotel } from '../../api/agentPreferences';
import Button from '../../components/Button';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Aurora, GlassCard, Reveal } from '../../components/common/Fx';
import platform from '../../config/platform';
import {
  MARKET_CATEGORIES, ACCOMMODATION_TYPES,
  getMarketCategoryInfo, getAccommodationTypeInfo, getCategoryLabel,
} from '../../config/hotelConfig';
import {
  Search, MapPin, Calendar, Users, Star, BedDouble,
  Clock, Coffee, ArrowRight, Globe, SortAsc,
} from 'lucide-react';
import {
  Sparkle, Medal, SealCheck, Buildings,
} from '@phosphor-icons/react';
import toast from 'react-hot-toast';

const MEAL_LABELS = { EP: 'Room Only', CP: 'Bed & Breakfast', MAP: 'Half Board', AP: 'Full Board' };

// ── Hotel property badges shown on card header ──
function HotelBadges({ hotel }) {
  const badges = [];

  // Portal Choice — admin curated (saffron)
  if (hotel.is_featured) {
    badges.push(
      <span key="portal" className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold"
        style={{ background: 'var(--accent)', color: 'white' }}>
        <Sparkle size={9} weight="fill" /> Portal Choice
      </span>
    );
  }

  // Agents Choice — trusted by agents (purple)
  if (hotel.agents_choice) {
    badges.push(
      <span key="agents" className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold"
        style={{ background: '#1d3e66', color: 'white' }}>
        <Medal size={9} weight="fill" /> Agents Choice
      </span>
    );
  }

  // HRACC verified (green) — only if admin verified
  if (hotel.hracc_verified && hotel.hotel_category) {
    badges.push(
      <span key="hracc" className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold"
        style={{ background: '#2d6a4f', color: 'white' }}>
        <SealCheck size={9} weight="fill" /> {getCategoryLabel(hotel.hotel_category)}
      </span>
    );
  }

  // HRACC self-declared (grey) — hotel declared but admin not verified yet
  if (!hotel.hracc_verified && hotel.hotel_category) {
    badges.push(
      <span key="hracc-self" className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold"
        style={{ background: '#f5f1e8', color: '#6e675f', border: '1px solid #e8e1d5' }}>
        {getCategoryLabel(hotel.hotel_category)}
      </span>
    );
  }

  if (badges.length === 0) return null;
  return <div className="flex flex-wrap gap-1.5 mt-1.5">{badges}</div>;
}

// ── Market category pill ──
function MarketCategoryPill({ category }) {
  if (!category) return null;
  const info = getMarketCategoryInfo(category);
  if (!info) return null;
  return (
    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
      style={{ background: info.bg, color: info.color }}>
      {info.label}
    </span>
  );
}

// ── Accommodation type tag ──
function AccommodationTypePill({ type }) {
  if (!type || type === 'hotel') return null;
  const info = getAccommodationTypeInfo(type);
  if (!info) return null;
  return (
    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full"
      style={{ background: 'var(--surface-alt)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
      {info.label}
    </span>
  );
}

// ── Platform score pill ──
function PlatformScore({ score }) {
  if (!score || score === 0) return null;
  const color = score >= 4 ? '#2d6a4f' : score >= 3 ? '#1e40af' : score >= 2 ? '#9a5b07' : '#6e675f';
  const bg = score >= 4 ? '#edf7f2' : score >= 3 ? '#e2eaf4' : score >= 2 ? '#fef9ec' : '#f5f1e8';
  return (
    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full"
      style={{ background: bg, color }}>
      <Star size={9} className="fill-current" />
      {Number(score).toFixed(1)}
    </span>
  );
}

// ── Rate tier badge ──
function RateBadge({ rateInfo }) {
  if (!rateInfo) return null;
  const isLocal = rateInfo.agent_rate_type === 'local';
  const hasSpecial = rateInfo.has_special_rate;
  return (
    <div className="flex flex-wrap gap-1.5">
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold"
        style={{
          background: isLocal ? '#edf7f2' : '#e2eaf4',
          color: isLocal ? '#2d6a4f' : '#1d3e66',
        }}>
        {isLocal ? <MapPin size={10} /> : <Globe size={10} />}
        {isLocal ? 'Local DMC Rate' : 'Standard Rate'}
      </span>
      {hasSpecial && (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <Sparkle size={10} weight="fill" />
          Special Rate
        </span>
      )}
    </div>
  );
}

export default function SearchPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const dayAfter = new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0];

  const [form, setForm] = useState({
    city: searchParams.get('city') || '',
    check_in: searchParams.get('check_in') || tomorrow,
    check_out: searchParams.get('check_out') || dayAfter,
    rooms: searchParams.get('rooms') || '1',
  });
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState(null);
  const [searchMeta, setSearchMeta] = useState(null);
  const [sortBy, setSortBy] = useState('price_low');

  // Active filter state
  const [filterCategory, setFilterCategory] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterBadge, setFilterBadge] = useState('');

  useEffect(() => {
    if (searchParams.get('city')) handleSearch();
  }, []);

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    if (!form.city) { toast.error('Select a city'); return; }
    if (!form.check_in || !form.check_out) { toast.error('Select dates'); return; }
    setSearching(true);
    // Reset filters on new search
    setFilterCategory('');
    setFilterType('');
    setFilterBadge('');
    try {
      const res = await searchAvailability({
        city: form.city,
        check_in: form.check_in,
        check_out: form.check_out,
        rooms: Number(form.rooms),
      });
      setResults(res.data.results || []);
      setSearchMeta(res.data.search);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Search failed');
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  // Apply filters then sort
  const filteredResults = results ? results.filter(r => {
    if (filterCategory && r.hotel.market_category !== filterCategory) return false;
    if (filterType && r.hotel.accommodation_type !== filterType) return false;
    if (filterBadge === 'portal' && !r.hotel.is_featured) return false;
    if (filterBadge === 'agents' && !r.hotel.agents_choice) return false;
    if (filterBadge === 'hracc' && !r.hotel.hotel_category) return false;
    return true;
  }) : null;

  const sortedResults = filteredResults ? [...filteredResults].sort((a, b) => {
    if (sortBy === 'price_low') return a.availability.total_price - b.availability.total_price;
    if (sortBy === 'price_high') return b.availability.total_price - a.availability.total_price;
    if (sortBy === 'score') return (b.hotel.platform_score || 0) - (a.hotel.platform_score || 0);
    if (sortBy === 'rating') return (b.hotel.star_rating || 0) - (a.hotel.star_rating || 0);
    return 0;
  }) : null;

  const handleSelectRoom = (result) => {
    sessionStorage.setItem('selectedRoom', JSON.stringify({
      ...result,
      search: { ...form, rooms: Number(form.rooms) },
    }));
    navigate('/agent/book');
  };

  // Derive available filter options from results
  const availableCategories = results
    ? [...new Set(results.map(r => r.hotel.market_category).filter(Boolean))]
    : [];
  const availableTypes = results
    ? [...new Set(results.map(r => r.hotel.accommodation_type).filter(Boolean))]
    : [];

  return (
    <div className="space-y-5">
      {/* ── Page header ── */}
      <div className="zaal-aurora zaal-grain relative rounded-3xl px-6 py-7 lg:px-9 lg:py-8 overflow-hidden">
        <Aurora variant="light" />
        <div className="absolute inset-0 zaal-mesh-dark opacity-50 pointer-events-none" />
        <div className="relative z-10 animate-fade-up">
          <p style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--accent-text)', marginBottom: '8px' }}>
            Live availability
          </p>
          <h1
            className="font-display text-gradient-navy"
            style={{ fontSize: 'clamp(2rem, 3.6vw, 2.8rem)', fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 0.98 }}
          >
            Search Hotels
          </h1>
          <p className="text-sm mt-2.5" style={{ color: 'var(--text-secondary)' }}>
            Find available rooms across verified properties
          </p>
        </div>
      </div>

      {/* Search form */}
      <div className="glass-liquid p-5 -mt-10 relative z-20 mx-1 lg:mx-4" style={{ boxShadow: 'var(--shadow-xl)' }}>
        <form onSubmit={handleSearch} className="flex flex-col lg:flex-row gap-3 relative z-10">
          <div className="flex-1">
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              <MapPin size={12} className="inline mr-1" /> City
            </label>
            <select
              className="input-base"
              value={form.city}
              onChange={e => setForm({ ...form, city: e.target.value })}
              required
            >
              <option value="">Select city</option>
              {platform.regions.map(region => (
                <optgroup key={region.id} label={region.name}>
                  {region.cities.map(city => (
                    <option key={city} value={city}>{city}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div className="flex-1">
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              <Calendar size={12} className="inline mr-1" /> Check-in
            </label>
            <input type="date"
              className="input-base"
              value={form.check_in}
              min={new Date().toISOString().split('T')[0]}
              onChange={e => setForm({ ...form, check_in: e.target.value })}
              required
            />
          </div>

          <div className="flex-1">
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              <Calendar size={12} className="inline mr-1" /> Check-out
            </label>
            <input type="date"
              className="input-base"
              value={form.check_out}
              min={form.check_in || new Date().toISOString().split('T')[0]}
              onChange={e => setForm({ ...form, check_out: e.target.value })}
              required
            />
          </div>

          <div className="w-full lg:w-24">
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              <BedDouble size={12} className="inline mr-1" /> Rooms
            </label>
            <input type="number" min="1" max="20"
              className="input-base"
              value={form.rooms}
              onChange={e => setForm({ ...form, rooms: e.target.value })}
            />
          </div>

          <div className="flex items-end">
            <Button type="submit" loading={searching} size="lg" className="w-full lg:w-auto">
              <Search size={18} className="mr-1.5" /> Search
            </Button>
          </div>
        </form>
      </div>

      {/* Results */}
      {sortedResults !== null && (
        <>
          {/* Results header + filters */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
                {sortedResults.length} of {results.length} {results.length === 1 ? 'result' : 'results'}
              </p>
              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                {searchMeta && (
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {searchMeta.city} · {platform.formatDateShort(searchMeta.check_in)} → {platform.formatDateShort(searchMeta.check_out)} · {searchMeta.nights}N · {searchMeta.rooms}R
                  </p>
                )}
                {searchMeta?.agent_rate_type && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold"
                    style={{
                      background: searchMeta.agent_rate_type === 'local' ? '#edf7f2' : '#e2eaf4',
                      color: searchMeta.agent_rate_type === 'local' ? '#2d6a4f' : '#1d3e66',
                    }}>
                    {searchMeta.agent_rate_type === 'local' ? <MapPin size={9} /> : <Globe size={9} />}
                    {searchMeta.agent_rate_type === 'local' ? 'Local DMC Rates' : 'Standard Rates'}
                  </span>
                )}
              </div>
            </div>

            {/* Filters + Sort */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Category filter */}
              {availableCategories.length > 1 && (
                <select
                  value={filterCategory}
                  onChange={e => setFilterCategory(e.target.value)}
                  className="text-xs border rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-white"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <option value="">All categories</option>
                  {availableCategories.map(c => {
                    const info = getMarketCategoryInfo(c);
                    return <option key={c} value={c}>{info?.label || c}</option>;
                  })}
                </select>
              )}

              {/* Type filter */}
              {availableTypes.length > 1 && (
                <select
                  value={filterType}
                  onChange={e => setFilterType(e.target.value)}
                  className="text-xs border rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-white"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <option value="">All types</option>
                  {availableTypes.map(t => {
                    const info = getAccommodationTypeInfo(t);
                    return <option key={t} value={t}>{info ? `${info.icon} ${info.label}` : t}</option>;
                  })}
                </select>
              )}

              {/* Badge filter */}
              <select
                value={filterBadge}
                onChange={e => setFilterBadge(e.target.value)}
                className="text-xs border rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-white"
                style={{ borderColor: 'var(--border)' }}
              >
                <option value="">All properties</option>
                <option value="portal">Portal Choice</option>
                <option value="agents">Agents Choice</option>
                <option value="hracc">HRACC Classified</option>
              </select>

              {/* Sort */}
              <div className="flex items-center gap-1.5">
                <SortAsc size={14} style={{ color: 'var(--text-secondary)' }} />
                <select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                  className="text-xs border rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-white"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <option value="price_low">Price: Low to High</option>
                  <option value="price_high">Price: High to Low</option>
                  <option value="score">Platform Score</option>
                  <option value="rating">Star Rating</option>
                </select>
              </div>
            </div>
          </div>

          {/* Result cards */}
          {sortedResults.length === 0 ? (
            <div className="rounded-xl p-12 text-center" style={{ background: 'white', border: '1px solid var(--border)' }}>
              <Search size={36} className="mx-auto mb-3" style={{ color: 'var(--border-strong)' }} />
              <h3 className="text-lg font-semibold mb-1" style={{ color: 'var(--text)' }}>No results match your filters</h3>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Try clearing filters or adjusting dates.
              </p>
              <button
                onClick={() => { setFilterCategory(''); setFilterType(''); setFilterBadge(''); }}
                className="mt-3 text-sm font-medium"
                style={{ color: 'var(--primary)' }}
              >
                Clear all filters
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedResults.map((result, idx) => (
                <Reveal key={idx} delay={Math.min(idx, 6) * 70}>
                <GlassCard
                  surface="card"
                  conic
                  className="group overflow-hidden hover-lift"
                >
                  <div className="flex flex-col lg:flex-row relative z-[2]">

                    {/* Cover image strip with smooth zoom on hover */}
                    {result.hotel.cover_image_url && (
                      <div className="lg:w-[190px] lg:flex-shrink-0 h-44 lg:h-auto overflow-hidden relative">
                        <div
                          className="w-full h-full transition-transform duration-500 ease-out group-hover:scale-105"
                          style={{
                            background: `url(${result.hotel.cover_image_url}) center/cover no-repeat`,
                          }}
                        />
                      </div>
                    )}
                    {!result.hotel.cover_image_url && (
                      <div
                        className="hidden lg:flex lg:w-[150px] lg:flex-shrink-0 items-center justify-center transition-colors group-hover:bg-[var(--primary-dark)]"
                        style={{ background: 'linear-gradient(135deg, var(--primary-dark), var(--primary))', color: 'var(--accent)' }}
                      >
                        <Buildings size={38} weight="thin" />
                      </div>
                    )}

                    {/* Card body */}
                    <div className="flex-1 p-5">
                      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">

                        {/* Hotel + Room info */}
                        <div className="flex-1">
                          {/* Hotel name + badges row */}
                          <div className="mb-2">
                            <div className="flex items-start gap-2 flex-wrap">
                              <h3 className="text-base font-semibold" style={{ color: 'var(--text)' }}>
                                {result.hotel.name}
                              </h3>
                              <PlatformScore score={result.hotel.platform_score} />
                            </div>

                            {/* Category + type pills */}
                            <div className="flex items-center gap-1.5 flex-wrap mt-1">
                              <MarketCategoryPill category={result.hotel.market_category} />
                              <AccommodationTypePill type={result.hotel.accommodation_type} />
                              <span className="text-xs flex items-center gap-0.5" style={{ color: 'var(--text-secondary)' }}>
                                <MapPin size={10} className="inline" />
                                {result.hotel.area || result.hotel.city}
                              </span>
                            </div>

                            {/* Portal/Agents/HRACC badges */}
                            <HotelBadges hotel={result.hotel} />
                          </div>

                          {/* Room type details */}
                          <div className="rounded-lg p-3 mb-3" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
                            <div className="flex items-center justify-between mb-1.5">
                              <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
                                {result.room_type.name}
                              </p>
                              <span
                                className="text-xs px-2 py-0.5 rounded-full"
                                style={{ background: 'white', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}
                              >
                                {result.availability.rooms_available} left
                              </span>
                            </div>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                              <span><Users size={11} className="inline mr-1" />{result.room_type.max_adults} adults, {result.room_type.max_children} children</span>
                              <span><Coffee size={11} className="inline mr-1" />{MEAL_LABELS[result.room_type.meal_plan] || result.room_type.meal_plan}</span>
                              <span><Clock size={11} className="inline mr-1" />In: {result.hotel.check_in_time} · Out: {result.hotel.check_out_time}</span>
                            </div>
                            {result.room_type.amenities?.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {result.room_type.amenities.slice(0, 5).map(a => (
                                  <span key={a} className="text-[11px] px-2 py-0.5 rounded-full"
                                    style={{ background: 'white', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}>
                                    {a}
                                  </span>
                                ))}
                                {result.room_type.amenities.length > 5 && (
                                  <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                                    +{result.room_type.amenities.length - 5}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Rate tier badge */}
                          <RateBadge rateInfo={result.rate_info} />
                        </div>

                        {/* Price + Book */}
                        <div className="lg:text-right lg:min-w-[200px] flex lg:flex-col items-center lg:items-end justify-between lg:justify-start gap-3 lg:pl-4" style={{ borderLeft: '1px solid var(--border)' }}>
                          <div>
                            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                              Total for {result.availability.nights}N × {result.availability.rooms_requested}R
                            </p>
                            <p
                              className="font-display text-gradient-navy"
                              style={{ fontSize: '1.9rem', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05 }}
                            >
                              {platform.formatCurrency(result.availability.total_price)}
                            </p>
                            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                              {platform.formatCurrency(Math.round(result.availability.total_price / result.availability.nights / result.availability.rooms_requested))}/room/night
                            </p>
                            {result.rate_info?.rate_source === 'tier_rate_card' && (
                              <p className="text-[10px] mt-1 font-medium" style={{
                                color: result.rate_info.agent_rate_type === 'local' ? '#2d6a4f' : '#1d3e66',
                              }}>
                                <span className="inline-flex items-center gap-1">
                                  {result.rate_info.agent_rate_type === 'local'
                                    ? <><SealCheck size={11} weight="fill" /> Preferred local pricing</>
                                    : <><Globe size={11} /> Standard B2B pricing</>}
                                </span>
                              </p>
                            )}
                          </div>
                          <Button onClick={() => handleSelectRoom(result)} className="whitespace-nowrap">
                            Book Now <ArrowRight size={16} className="ml-1" />
                          </Button>
                          <button
                            type="button"
                            className="text-xs text-[var(--primary)]"
                            onClick={async (e) => {
                              e.stopPropagation();
                              try {
                                await addPreferredHotel({ hotel_id: result.hotel.id, destination: result.hotel.city });
                                toast.success('Added to preferred hotels');
                              } catch (err) {
                                toast.error(err.response?.data?.message || 'Already preferred or failed');
                              }
                            }}
                          >
                            Prefer this hotel
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </GlassCard>
                </Reveal>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
