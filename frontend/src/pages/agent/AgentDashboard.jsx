import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getAgentBookings } from '../../api/agentBookings';
import { discoverHotels } from '../../api/search';
import { useAuth } from '../../contexts/AuthContext';
import StatusBadge from '../../components/StatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import { GlassCard } from '../../components/common/Fx';
import platform from '../../config/platform';
import { MARKET_CATEGORIES } from '../../config/hotelConfig';

import {
  MagnifyingGlass, ClipboardText, CalendarBlank,
  ArrowRight, CaretRight, MapPin,
  Buildings, Star, SealCheck, Medal, TrendUp,
  Waves, TreePalm, Tent, ArrowUpRight, Warning,
  Sparkle, House,
} from '@phosphor-icons/react';


import toast from 'react-hot-toast';

// ─── Helpers ────────────────────────────────────────────

function formatINR(amount) {
  return '₹' + Number(amount || 0).toLocaleString('en-IN');
}

function formatDateShort(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

// Market category color map
// Derived from the single category ladder in hotelConfig, so chips match everywhere.
const CATEGORY_COLORS = Object.fromEntries(
  MARKET_CATEGORIES.map((c) => [c.value, { bg: c.bg, color: c.color }]),
);

// Accommodation type icon map
const TYPE_ICONS = {
  houseboat: Waves,
  resort:    TreePalm,
  camp:      Tent,
  heritage:  Buildings,
  boutique:  Sparkle,
  homestay:  House,
  hotel:     Buildings,
  default:   Buildings,
};

// ─── Sub-components ─────────────────────────────────────

// Hotel card for discovery sections
function HotelCard({ hotel, onClick }) {
  const catInfo = CATEGORY_COLORS[hotel.market_category] || CATEGORY_COLORS.standard;
  const TypeIcon = TYPE_ICONS[hotel.accommodation_type] || TYPE_ICONS.default;
  const hasPhoto = Boolean(hotel.cover_image_url);

  // Cap the badge stack at two so it never covers the image.
  const badges = [
    hotel.is_featured && { key: 'choice', label: 'Choice', Icon: Sparkle, cls: 'badge-saffron-glow' },
    hotel.agents_choice && { key: 'agents', label: 'Agents', Icon: Medal, cls: 'badge-navy-glow' },
    hotel.hracc_verified && { key: 'hracc', label: 'HRACC', Icon: SealCheck, cls: 'badge-emerald-glow' },
  ].filter(Boolean);
  const shown = badges.slice(0, 2);
  const overflow = badges.length - shown.length;

  return (
    <GlassCard
      as="button"
      surface="card"
      conic
      onClick={onClick}
      className="text-left overflow-hidden group flex-shrink-0 hover-lift"
      style={{ width: '248px' }}
    >
      {/* ── Media ── */}
      <div className="relative overflow-hidden" style={{ height: '156px' }}>
        {hasPhoto ? (
          <div
            className="w-full h-full transition-transform duration-[600ms] ease-out group-hover:scale-[1.08]"
            style={{ background: `url(${hotel.cover_image_url}) center/cover no-repeat` }}
          />
        ) : (
          /* No photo is the common case, so make it a designed state
             rather than an empty box: navy ground, woven mesh, gold bloom. */
          <div className="w-full h-full relative zaal-gradient-navy transition-transform duration-[600ms] ease-out group-hover:scale-[1.06]">
            <div className="absolute inset-0 zaal-mesh opacity-80" />
            <div
              className="morph-blob absolute"
              style={{
                width: '150px', height: '150px', right: '-40px', top: '-38px',
                background: 'radial-gradient(circle, rgba(200,150,62,0.42) 0%, transparent 68%)',
              }}
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <TypeIcon
                size={46}
                weight="light"
                style={{ color: 'rgba(200,150,62,0.72)', filter: 'drop-shadow(0 4px 14px rgba(200,150,62,0.35))' }}
              />
            </div>
          </div>
        )}

        {/* scrims keep badges and score legible over any photo */}
        <div className="absolute inset-x-0 top-0 h-16 pointer-events-none"
             style={{ background: 'linear-gradient(180deg, rgba(7,21,38,0.55), transparent)' }} />
        <div className="absolute inset-x-0 bottom-0 h-14 pointer-events-none"
             style={{ background: 'linear-gradient(0deg, rgba(7,21,38,0.60), transparent)' }} />

        {/* badges */}
        <div className="absolute top-2.5 left-2.5 flex gap-1 flex-wrap pr-2">
          {shown.map(({ key, label, Icon, cls }) => (
            <span key={key} className={`badge ${cls} !text-[10px] !px-2 !py-[3px]`}>
              <Icon size={9} weight="fill" /> {label}
            </span>
          ))}
          {overflow > 0 && (
            <span className="badge !text-[10px] !px-2 !py-[3px]"
                  style={{ background: 'rgba(255,255,255,0.22)', color: '#fff', backdropFilter: 'blur(8px)' }}>
              +{overflow}
            </span>
          )}
        </div>

        {/* score */}
        {hotel.platform_score > 0 && (
          <div
            className="absolute bottom-2.5 right-2.5 flex items-center gap-1 px-2 py-[3px] rounded-full text-[11px] font-bold"
            style={{
              background: 'rgba(255,255,255,0.16)',
              backdropFilter: 'blur(10px) saturate(160%)',
              border: '1px solid rgba(255,255,255,0.25)',
              color: '#fff',
            }}
          >
            <Star size={9} weight="fill" style={{ color: 'var(--accent-light)' }} />
            {Number(hotel.platform_score).toFixed(1)}
          </div>
        )}

        {/* room count sits bottom-left, fills the empty scrim */}
        {hotel.total_rooms > 0 && (
          <p className="absolute bottom-3 left-3 text-[10.5px] font-semibold tracking-wide"
             style={{ color: 'rgba(255,255,255,0.82)' }}>
            {hotel.total_rooms} rooms
          </p>
        )}
      </div>

      {/* ── Body ── */}
      <div className="p-3.5 relative z-[2]">
        <p
          className="font-display text-[15px] font-bold leading-tight truncate"
          style={{ color: 'var(--text)', letterSpacing: '-0.01em' }}
        >
          {hotel.hotel_name}
        </p>

        <div className="flex items-center gap-1 mt-1 mb-2.5">
          <MapPin size={10} style={{ color: 'var(--accent)', flexShrink: 0 }} />
          <p className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>
            {hotel.area ? `${hotel.area}, ` : ''}{hotel.city}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            {hotel.market_category && (
              <span
                className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                style={{ background: catInfo.bg, color: catInfo.color }}
              >
                {hotel.market_category.charAt(0).toUpperCase() + hotel.market_category.slice(1)}
              </span>
            )}
            {hotel.accommodation_type && hotel.accommodation_type !== 'hotel' && (
              <span
                className="text-[10px] font-medium px-2 py-0.5 rounded-full"
                style={{ background: 'var(--surface-alt)', color: 'var(--text-secondary)' }}
              >
                {hotel.accommodation_type.charAt(0).toUpperCase() + hotel.accommodation_type.slice(1)}
              </span>
            )}
          </div>

          {/* reveals on hover, gives the card a payoff */}
          <span
            className="flex items-center gap-1 text-[11px] font-bold flex-shrink-0 opacity-0 -translate-x-1 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0"
            style={{ color: 'var(--accent-text)' }}
          >
            Rates <CaretRight size={10} weight="bold" />
          </span>
        </div>
      </div>
    </GlassCard>
  );
}

// Horizontal scrollable hotel section
function HotelSection({ title, icon: Icon, iconColor, hotels, onHotelClick, emptyMessage }) {
  if (!hotels || hotels.length === 0) return null;
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Icon size={16} weight="fill" style={{ color: iconColor || 'var(--primary)' }} />
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>{title}</h3>
        </div>
        <button
          className="text-xs font-semibold flex items-center gap-0.5"
          style={{ color: 'var(--primary)' }}
          onClick={() => onHotelClick(null)}
        >
          View all <CaretRight size={12} weight="bold" />
        </button>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none' }}>
        {hotels.map(hotel => (
          <HotelCard
            key={hotel.id}
            hotel={hotel}
            onClick={() => onHotelClick(hotel)}
          />
        ))}
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────

export default function AgentDashboard() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [discovery, setDiscovery] = useState(null);
  const [loading, setLoading] = useState(true);
  const [discoveryLoading, setDiscoveryLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    loadBookings();
    loadDiscovery();
  }, []);

  const loadBookings = async () => {
    try {
      const res = await getAgentBookings();
      setBookings(res.data);
    } catch (err) {
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const loadDiscovery = async () => {
    try {
      const res = await discoverHotels();
      setDiscovery(res.data);
    } catch (err) {
      // Discovery is non-critical — fail silently
    } finally {
      setDiscoveryLoading(false);
    }
  };

  const handleHotelClick = (hotel) => {
    if (!hotel) {
      navigate('/agent/search');
      return;
    }
    navigate(`/agent/search?city=${hotel.city}`);
  };

  if (loading) return <LoadingSpinner size="lg" />;

  // ── Booking derived state
  const held      = bookings.filter(b => b.status === 'held');
  const pending   = bookings.filter(b => b.status === 'pending');
  const confirmed = bookings.filter(b => b.status === 'confirmed');
  const completed = bookings.filter(b => b.status === 'completed');

  const totalSpent = [...confirmed, ...completed].reduce(
    (sum, b) => sum + Number(b.final_total || b.agent_rate_total || 0), 0,
  );

  const today = new Date().toISOString().split('T')[0];
  const upcoming = confirmed
    .filter(b => b.check_in >= today)
    .sort((a, b) => a.check_in.localeCompare(b.check_in))
    .slice(0, 5);

  const recent = bookings.slice(0, 8);
  const hasHolds = held.length > 0;

  return (
    <div className="space-y-7">

      {/* ── Hero Banner ── */}
      <div
        className="rounded-2xl p-6 lg:p-8 relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, var(--primary-dark) 0%, var(--primary) 60%, #2d5986 100%)',
          boxShadow: '0 8px 32px rgba(13,33,55,0.2)',
        }}
      >
        {/* Subtle texture overlays — not the generic circle blobs */}
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: 'repeating-linear-gradient(45deg, white 0, white 1px, transparent 0, transparent 50%)',
            backgroundSize: '20px 20px',
          }}
        />
        <div
          className="absolute right-0 bottom-0 w-48 h-48 opacity-10"
          style={{
            background: 'var(--accent)',
            borderRadius: '60% 40% 30% 70% / 60% 30% 70% 40%',
            transform: 'translate(30%, 30%)',
          }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div>
            <p className="text-sm mb-1" style={{ color: 'rgba(255,255,255,0.55)' }}>Welcome back</p>
            <h1
              className="font-display text-white leading-tight mb-1"
              style={{ fontSize: '1.7rem', fontWeight: 700, letterSpacing: '-0.02em' }}
            >
              {user?.name}
            </h1>
            {user?.company_name && (
              <p className="text-sm flex items-center gap-1.5" style={{ color: 'rgba(255,255,255,0.5)' }}>
                <Buildings size={13} />
                {user.company_name}
              </p>
            )}
          </div>

          {/* Quick stat pills */}
          <div className="flex flex-wrap gap-2">
            <div
              className="px-4 py-2.5 rounded-xl text-center min-w-[72px]"
              style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.12)' }}
            >
              <p className="text-white font-bold text-xl leading-none">{confirmed.length}</p>
              <p className="text-[11px] mt-0.5" style={{ color: 'rgba(255,255,255,0.55)' }}>Confirmed</p>
            </div>
            <div
              className="px-4 py-2.5 rounded-xl text-center min-w-[72px]"
              style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.12)' }}
            >
              <p className="text-white font-bold text-xl leading-none">{pending.length}</p>
              <p className="text-[11px] mt-0.5" style={{ color: 'rgba(255,255,255,0.55)' }}>Pending</p>
            </div>
            <div
              className="px-4 py-2.5 rounded-xl text-center min-w-[72px]"
              style={{
                background: hasHolds ? 'rgba(200,150,62,0.25)' : 'rgba(255,255,255,0.1)',
                border: hasHolds ? '1px solid rgba(200,150,62,0.4)' : '1px solid rgba(255,255,255,0.12)',
              }}
            >
              <p className="font-bold text-xl leading-none" style={{ color: hasHolds ? '#fbbf24' : 'white' }}>
                {held.length}
              </p>
              <p className="text-[11px] mt-0.5" style={{ color: 'rgba(255,255,255,0.55)' }}>Holds</p>
            </div>
            <button
              onClick={() => navigate('/agent/search')}
              className="px-5 py-2.5 rounded-xl font-semibold text-sm flex items-center gap-2 transition-all"
              style={{ background: 'var(--accent)', color: 'white' }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--accent-light)'}
              onMouseLeave={e => e.currentTarget.style.background = 'var(--accent)'}
            >
              <MagnifyingGlass size={15} weight="bold" />
              Search Hotels
            </button>
          </div>
        </div>
      </div>

      {/* ── Held bookings alert ── */}
      {hasHolds && (
        <div
          className="flex items-start gap-3 p-4 rounded-xl"
          style={{
            background: 'var(--warning-bg)',
            border: '1px solid rgba(194,130,10,0.25)',
          }}
        >
          <Warning size={18} weight="fill" style={{ color: 'var(--warning)', flexShrink: 0, marginTop: '1px' }} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold" style={{ color: 'var(--warning)' }}>
              {held.length} held booking{held.length > 1 ? 's' : ''} — confirm before they expire
            </p>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Held bookings expire after the hold timer runs out. Confirm them to secure the reservation.
            </p>
          </div>
          <button
            onClick={() => navigate('/agent/bookings')}
            className="flex items-center gap-1 text-xs font-semibold flex-shrink-0"
            style={{ color: 'var(--warning)' }}
          >
            Review <CaretRight size={12} weight="bold" />
          </button>
        </div>
      )}

      {/* ── Total Value Stat ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="stat-card p-5">
          <p className="section-label mb-2">Total Value</p>
          <p
            className="font-display leading-none"
            style={{ fontSize: '1.7rem', fontWeight: 700, color: 'var(--text)', letterSpacing: '-0.02em' }}
          >
            {formatINR(totalSpent)}
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Confirmed + completed</p>
        </div>
        <div className="stat-card p-5">
          <p className="section-label mb-2">Confirmed</p>
          <p
            className="font-display leading-none"
            style={{ fontSize: '1.7rem', fontWeight: 700, color: 'var(--success)', letterSpacing: '-0.02em' }}
          >
            {confirmed.length}
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Active bookings</p>
        </div>
        <div className="stat-card p-5">
          <p className="section-label mb-2">Completed</p>
          <p
            className="font-display leading-none"
            style={{ fontSize: '1.7rem', fontWeight: 700, color: 'var(--text)', letterSpacing: '-0.02em' }}
          >
            {completed.length}
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Total stays done</p>
        </div>
        <div className="stat-card p-5">
          <p className="section-label mb-2">Upcoming</p>
          <p
            className="font-display leading-none"
            style={{ fontSize: '1.7rem', fontWeight: 700, color: 'var(--primary)', letterSpacing: '-0.02em' }}
          >
            {upcoming.length}
          </p>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>Next check-ins</p>
        </div>
      </div>

      {/* ── Discovery Feed ── */}
      {!discoveryLoading && discovery && (
        <div
          className="rounded-xl p-5 space-y-7"
          style={{ background: 'white', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}
        >
          <div className="flex items-center justify-between">
            <div>
              <h2
                className="font-display"
                style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text)', letterSpacing: '-0.01em' }}
              >
                Explore Properties
              </h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Curated hotels, resorts and stays across Kashmir
              </p>
            </div>
            <button
              onClick={() => navigate('/agent/search')}
              className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
              style={{ color: 'var(--primary)', background: 'var(--info-bg)', border: '1px solid rgba(26,58,92,0.12)' }}
            >
              <MagnifyingGlass size={12} weight="bold" />
              Full Search
            </button>
          </div>

          {/* Portal Choice */}
          {discovery.portal_choice?.length > 0 && (
            <HotelSection
              title="Portal Choice"
              icon={Sparkle}
              iconColor="var(--accent)"
              hotels={discovery.portal_choice}
              onHotelClick={handleHotelClick}
            />
          )}

          {discovery.recently_added?.length > 0 && (
            <HotelSection
              title="Recently Added"
              icon={Buildings}
              iconColor="var(--primary)"
              hotels={discovery.recently_added}
              onHotelClick={handleHotelClick}
            />
          )}

          {/* Agents Choice */}
          {discovery.agents_choice?.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Medal size={16} weight="fill" style={{ color: '#1d3e66' }} />
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>Agents Choice</h3>
                  <span
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                    style={{ background: '#f5f3ff', color: '#1d3e66' }}
                  >
                    Trusted by agents
                  </span>
                </div>
                <button
                  className="text-xs font-semibold flex items-center gap-0.5"
                  style={{ color: 'var(--primary)' }}
                  onClick={() => navigate('/agent/search')}
                >
                  View all <CaretRight size={12} weight="bold" />
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none' }}>
                {discovery.agents_choice.map(hotel => (
                  <HotelCard key={hotel.id} hotel={hotel} onClick={() => handleHotelClick(hotel)} />
                ))}
              </div>
            </div>
          )}

          {/* Top Rated */}
          {discovery.top_rated?.length > 0 && (
            <HotelSection
              title="Highest Rated"
              icon={Star}
              iconColor="#d9a22c"
              hotels={discovery.top_rated}
              onHotelClick={handleHotelClick}
            />
          )}

          {/* HRACC Rated */}
          {discovery.hracc_rated?.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <SealCheck size={16} weight="fill" style={{ color: '#2d6a4f' }} />
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>HRACC Classified</h3>
                  <span
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                    style={{ background: '#edf7f2', color: '#2d6a4f' }}
                  >
                    Government rated
                  </span>
                </div>
                <button
                  className="text-xs font-semibold flex items-center gap-0.5"
                  style={{ color: 'var(--primary)' }}
                  onClick={() => navigate('/agent/search')}
                >
                  View all <CaretRight size={12} weight="bold" />
                </button>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none' }}>
                {discovery.hracc_rated.map(hotel => (
                  <HotelCard key={hotel.id} hotel={hotel} onClick={() => handleHotelClick(hotel)} />
                ))}
              </div>
            </div>
          )}

          {/* Houseboats */}
          {discovery.houseboats?.length > 0 && (
            <HotelSection
              title="Dal Lake Houseboats"
              icon={Waves}
              iconColor="#0369a1"
              hotels={discovery.houseboats}
              onHotelClick={handleHotelClick}
            />
          )}

          {/* Resorts & Camps */}
          {discovery.resorts_and_camps?.length > 0 && (
            <HotelSection
              title="Resorts, Camps & Heritage"
              icon={TreePalm}
              iconColor="#047857"
              hotels={discovery.resorts_and_camps}
              onHotelClick={handleHotelClick}
            />
          )}
        </div>
      )}

      {/* ── Upcoming Stays + Recent Bookings ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Upcoming */}
        <div
          className="rounded-xl overflow-hidden"
          style={{ background: 'white', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}
        >
          <div
            className="flex items-center justify-between px-5 py-4"
            style={{ borderBottom: '1px solid var(--border)' }}
          >
            <div>
              <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>Upcoming Stays</h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>Next confirmed check-ins</p>
            </div>
          </div>
          <div>
            {upcoming.length === 0 ? (
              <div className="px-5 py-12 text-center flex flex-col items-center gap-3">
                <CalendarBlank size={32} weight="thin" style={{ color: 'var(--border-strong)' }} />
                <div>
                  <p className="text-sm font-medium" style={{ color: 'var(--text)' }}>No upcoming stays</p>
                  <button
                    onClick={() => navigate('/agent/search')}
                    className="text-xs font-semibold mt-1"
                    style={{ color: 'var(--primary)' }}
                  >
                    Search & book hotels
                  </button>
                </div>
              </div>
            ) : (
              upcoming.map((b, idx) => (
                <div
                  key={b.id}
                  className="flex items-center gap-3 px-5 py-3.5 transition-colors"
                  style={{ borderBottom: idx < upcoming.length - 1 ? '1px solid var(--border)' : 'none' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--surface)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <div
                    className="h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0"
                    style={{ background: 'var(--success-bg)' }}
                  >
                    <MapPin size={16} weight="fill" style={{ color: 'var(--success)' }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate" style={{ color: 'var(--text)' }}>
                      {b.hotel?.hotel_name || 'Hotel'}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {formatDateShort(b.check_in)} → {formatDateShort(b.check_out)}
                      {' '}· {b.nights}N · {b.rooms}R · {b.guest_name}
                    </p>
                  </div>
                  <span className="text-xs font-semibold flex-shrink-0" style={{ color: 'var(--text)' }}>
                    {formatINR(b.final_total || b.agent_rate_total)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Bookings */}
        <div
          className="rounded-xl overflow-hidden"
          style={{ background: 'white', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}
        >
          <div
            className="flex items-center justify-between px-5 py-4"
            style={{ borderBottom: '1px solid var(--border)' }}
          >
            <div>
              <h3 className="text-sm font-semibold" style={{ color: 'var(--text)' }}>Recent Bookings</h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>All booking activity</p>
            </div>
            {bookings.length > 0 && (
              <button
                onClick={() => navigate('/agent/bookings')}
                className="text-xs font-semibold flex items-center gap-0.5"
                style={{ color: 'var(--primary)' }}
              >
                View all <CaretRight size={13} weight="bold" />
              </button>
            )}
          </div>
          <div>
            {recent.length === 0 ? (
              <div className="px-5 py-12 text-center flex flex-col items-center gap-3">
                <ClipboardText size={32} weight="thin" style={{ color: 'var(--border-strong)' }} />
                <div>
                  <p className="text-sm font-medium" style={{ color: 'var(--text)' }}>No bookings yet</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>Start by searching for hotels</p>
                </div>
              </div>
            ) : (
              recent.map((b, idx) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between px-5 py-3.5 transition-colors"
                  style={{ borderBottom: idx < recent.length - 1 ? '1px solid var(--border)' : 'none' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--surface)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="h-1.5 w-1.5 rounded-full flex-shrink-0"
                      style={{
                        background:
                          b.status === 'held'      ? 'var(--warning)' :
                          b.status === 'pending'   ? '#466897' :
                          b.status === 'confirmed' ? 'var(--success)' :
                          b.status === 'cancelled' ? 'var(--danger)' : 'var(--text-muted)',
                      }}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate" style={{ color: 'var(--text)' }}>
                        {b.guest_name}
                      </p>
                      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {b.hotel?.hotel_name} · {formatDateShort(b.check_in)} · {b.booking_ref}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* ── Quick Region Access ── */}
      <div
        className="rounded-xl p-5"
        style={{ background: 'white', border: '1px solid var(--border)', boxShadow: 'var(--shadow-sm)' }}
      >
        <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--text)' }}>Search by Region</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {platform.regions.map(region => (
            <button
              key={region.id}
              onClick={() => navigate(`/agent/search?city=${region.cities[0]}`)}
              className="flex flex-col items-center gap-2 py-4 rounded-xl transition-all"
              style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}
              onMouseEnter={e => {
                e.currentTarget.style.background = 'var(--info-bg)';
                e.currentTarget.style.borderColor = 'rgba(26,58,92,0.2)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = 'var(--surface)';
                e.currentTarget.style.borderColor = 'var(--border)';
              }}
            >
              <MapPin size={20} weight="duotone" style={{ color: 'var(--primary)' }} />
              <span className="text-xs font-semibold" style={{ color: 'var(--text)' }}>{region.name}</span>
              <span className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                {region.cities.length} {region.cities.length === 1 ? 'city' : 'cities'}
              </span>
            </button>
          ))}
        </div>
      </div>

    </div>
  );
}
