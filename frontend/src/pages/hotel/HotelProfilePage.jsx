import { useState, useEffect, useRef } from 'react';
import { getMyHotel, createHotel, updateHotel, changePassword, requestCategoryUpgrade, getMyUpgradeRequests } from '../../api/hotels';
import { useAuth } from '../../contexts/AuthContext';
import {
  HOTEL_CATEGORIES, SIMPLIFIED_CATEGORIES, AMENITY_CATEGORIES, MARKET_CATEGORIES,
  ACCOMMODATION_TYPES, getAccommodationTypeInfo,
  calculatePlatformScore, getSuggestedCategory, getSuggestedFullCategory,
  getSuggestedMarketTier, getMarketTierLabel,
  getCategoryLabel, getSimplifiedFromCategory, validateCategoryAmenities,
  getMarketCategoryInfo, getNextHraccLevel, getQualifiedHraccLevel,
} from '../../config/hotelConfig';
import CategoryValidation from '../../components/CategoryValidation';
import Button from '../../components/Button';
import Input from '../../components/Input';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  Hotel, MapPin, Clock, Shield, Camera, Video, Lock,
  Save, Star, CheckCircle2, AlertTriangle, Globe, Plus,
  X, Eye, EyeOff, Image, Upload, Building2, Layers,
  Accessibility, BarChart3, Leaf, ParkingCircle, ShieldCheck,
  Gauge, Info, ChevronDown, ChevronRight, ArrowUpDown,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  Bed as AmBed, ForkKnife as AmDining, SwimmingPool as AmPool, Bell as AmBell,
  ShieldCheck as AmSafety, Wheelchair as AmAccess, Car as AmParking, Leaf as AmEco,
  CheckCircle as AmDefault,
} from '@phosphor-icons/react';

// Amenity category icons. Replaces the emoji that used to render here.
const AMENITY_ICONS = {
  room: AmBed, dining: AmDining, recreation: AmPool, services: AmBell,
  safety: AmSafety, accessibility: AmAccess, parking: AmParking, eco: AmEco,
};
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet default marker icon broken by webpack/vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Component to handle map click events
function MapClickHandler({ onMapClick }) {
  useMapEvents({ click: (e) => onMapClick(e.latlng.lat, e.latlng.lng) });
  return null;
}
import { uploadImage, uploadImages } from '../../api/upload';
import * as echarts from 'echarts';
import PageHeader from '../../components/PageHeader';

const SECTION_ICONS = {
  details: Hotel,
  property: Building2,
  amenities: CheckCircle2,
  rating: Gauge,
  location: MapPin,
  policies: Clock,
  media: Camera,
  verification: ShieldCheck,
  account: Lock,
};

const SECTIONS = [
  { id: 'details', label: 'Hotel Details' },
  { id: 'property', label: 'Property Info' },
  { id: 'amenities', label: 'Amenities' },
  { id: 'rating', label: 'Platform Rating' },
  { id: 'location', label: 'Location' },
  { id: 'policies', label: 'Policies' },
  { id: 'media', label: 'Photos & Videos' },
  { id: 'verification', label: 'Verification Docs' },
  { id: 'account', label: 'Account Settings' },
];

export default function HotelProfilePage() {
  const { user } = useAuth();
  const [hotel, setHotel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeSection, setActiveSection] = useState('details');

  const [form, setForm] = useState({});
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [showPw, setShowPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);

  // Create form
  const [createForm, setCreateForm] = useState({
    hotel_name: user?.company_name || '',
    city: user?.city || '',
    area: '',
    address: user?.address || '',
    contact_phone: user?.phone || '',
    contact_email: user?.email || '',
    star_rating: 0,
    description: '',
  });
  const [creating, setCreating] = useState(false);

  // Upgrade request state
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeCategory, setUpgradeCategory] = useState('');
  const [upgradeReason, setUpgradeReason] = useState('');
  const [submittingUpgrade, setSubmittingUpgrade] = useState(false);
  const [upgradeRequests, setUpgradeRequests] = useState([]);

  // Gauge chart
  const gaugeRef = useRef(null);
  const gaugeInstance = useRef(null);

  useEffect(() => { loadHotel(); }, []);

  // Live gauge update
  useEffect(() => {
    if (!gaugeRef.current || !hotel) return;
    const score = calculatePlatformScore({ ...hotel, ...form });

    if (gaugeInstance.current) gaugeInstance.current.dispose();
    const chart = echarts.init(gaugeRef.current);
    gaugeInstance.current = chart;

    const suggestedLabel = getMarketTierLabel(getSuggestedMarketTier(score.score));

    chart.setOption({
      series: [{
        type: 'gauge',
        startAngle: 180,
        endAngle: 0,
        min: 0,
        max: 5,
        splitNumber: 5,
        radius: '100%',
        center: ['50%', '75%'],
        axisLine: {
          lineStyle: {
            width: 20,
            color: [
              [0.2, '#c93a4e'],
              [0.4, '#d9a22c'],
              [0.6, '#466897'],
              [0.8, '#466897'],
              [1, '#3a8563'],
            ],
          },
        },
        pointer: {
          icon: 'path://M12.8,0.7l12,40.1H0.7L12.8,0.7z',
          length: '55%',
          width: 8,
          offsetCenter: [0, '-10%'],
          itemStyle: { color: '#16365c' },
        },
        axisTick: { distance: -20, length: 6, lineStyle: { color: '#fff', width: 1.5 } },
        splitLine: { distance: -22, length: 20, lineStyle: { color: '#fff', width: 2.5 } },
        axisLabel: {
          color: '#6e675f',
          distance: -12,
          fontSize: 10,
          formatter: (v) => {
            if (v === 0) return '';
            if (v === 1) return '1';
            if (v === 2) return '2';
            if (v === 3) return '3';
            if (v === 4) return '4';
            if (v === 5) return '5';
            return '';
          },
        },
        title: {
          offsetCenter: [0, '10%'],
          fontSize: 12,
          fontWeight: 600,
          color: '#4a443e',
        },
        detail: {
          fontSize: 28,
          fontWeight: 700,
          offsetCenter: [0, '-25%'],
          valueAnimation: true,
          formatter: (v) => v.toFixed(1),
          color: '#16365c',
        },
        data: [{ value: score.score, name: suggestedLabel }],
      }],
    });

    const handleResize = () => chart.resize();
    window.addEventListener('resize', handleResize);
    return () => { window.removeEventListener('resize', handleResize); chart.dispose(); };
  }, [form.amenities_structured, hotel, activeSection]);

  const loadHotel = async () => {
    try {
      const res = await getMyHotel();
      setHotel(res.data);
      setForm({
        hotel_name: res.data.hotel_name || '',
        description: res.data.description || '',
        city: res.data.city || '',
        area: res.data.area || '',
        address: res.data.address || '',
        contact_phone: res.data.contact_phone || '',
        contact_email: res.data.contact_email || '',
        star_rating: res.data.star_rating || 0,
        hotel_category: res.data.hotel_category || '',
        market_category: res.data.market_category || '',
        accommodation_type: res.data.accommodation_type || '',
        latitude: res.data.latitude || '',
        longitude: res.data.longitude || '',
        check_in_time: res.data.check_in_time || '14:00',
        check_out_time: res.data.check_out_time || '11:00',
        cancellation_policy: res.data.cancellation_policy || '',
        child_policy: res.data.child_policy || '',
        pet_policy: res.data.pet_policy || '',
        amenities: (res.data.amenities || []).join(', '),
        amenities_structured: res.data.amenities_structured || {},
        cover_image_url: res.data.cover_image_url || '',
        images: res.data.images || [],
        videos: res.data.videos || [],
        total_rooms: res.data.total_rooms || '',
        total_floors: res.data.total_floors || '',
        year_established: res.data.year_established || '',
        parking_capacity: res.data.parking_capacity || '',
        has_lift: res.data.has_lift || false,
        has_wheelchair_access: res.data.has_wheelchair_access || false,
        has_ramp: res.data.has_ramp || false,
        accessible_rooms: res.data.accessible_rooms || 0,
        geo_verification_photos: res.data.geo_verification_photos || [],
        verification_documents: res.data.verification_documents || [],
        outbound_visible: res.data.outbound_visible !== false,
      });
    } catch (err) {
      if (err.response?.status !== 404) toast.error('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!createForm.hotel_name.trim()) { toast.error('Hotel name is required'); return; }
    if (!createForm.city.trim()) { toast.error('City is required'); return; }
    if (!createForm.contact_phone.trim()) { toast.error('Contact phone is required'); return; }
    setCreating(true);
    try {
      await createHotel({
        hotel_name: createForm.hotel_name.trim(),
        city: createForm.city.trim(),
        area: createForm.area.trim() || undefined,
        address: createForm.address.trim() || undefined,
        contact_phone: createForm.contact_phone.trim(),
        contact_email: createForm.contact_email.trim() || undefined,
        star_rating: Number(createForm.star_rating) || undefined,
        description: createForm.description.trim() || undefined,
      });
      toast.success('Hotel profile created!');
      loadHotel();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create hotel');
    } finally {
      setCreating(false);
    }
  };

  const handleSave = async (section) => {
    setSaving(true);
    try {
      let payload = {};

      if (section === 'details') {
        if (!form.market_category) {
          toast.error('Please select a market category (Budget, Standard, Deluxe, etc.)');
          setSaving(false);
          return;
        }

        const marketLocked = hotel?.market_category_locked;
        if (!marketLocked && form.market_category) {
          const catInfo = getMarketCategoryInfo(form.market_category);
          const confirmed = window.confirm(
            `You are setting your market category as "${catInfo?.label || form.market_category}".\n\nOnce saved, this will be locked. Changes will require an upgrade request.\n\nContinue?`
          );
          if (!confirmed) { setSaving(false); return; }
        }

        payload = {
          hotel_name: form.hotel_name,
          description: form.description,
          city: form.city,
          area: form.area,
          address: form.address,
          contact_phone: form.contact_phone,
          contact_email: form.contact_email,
          star_rating: Number(form.star_rating),
          accommodation_type: form.accommodation_type || undefined,
          market_category: form.market_category,
          hotel_category: form.hotel_category || undefined,
          amenities: form.amenities.split(',').map(a => a.trim()).filter(Boolean),
          outbound_visible: form.outbound_visible !== false,
        };
      } else if (section === 'property') {
        payload = {
          total_rooms: form.total_rooms ? Number(form.total_rooms) : undefined,
          total_floors: form.total_floors ? Number(form.total_floors) : undefined,
          year_established: form.year_established ? Number(form.year_established) : undefined,
          parking_capacity: form.parking_capacity ? Number(form.parking_capacity) : undefined,
          has_lift: form.has_lift,
          has_wheelchair_access: form.has_wheelchair_access,
          has_ramp: form.has_ramp,
          accessible_rooms: Number(form.accessible_rooms) || 0,
        };
      } else if (section === 'amenities') {
        payload = {
          amenities_structured: form.amenities_structured,
        };
      } else if (section === 'verification') {
        payload = {
          geo_verification_photos: form.geo_verification_photos,
          verification_documents: form.verification_documents,
        };
      } else if (section === 'location') {
        payload = {
          latitude: form.latitude ? Number(form.latitude) : undefined,
          longitude: form.longitude ? Number(form.longitude) : undefined,
        };
      } else if (section === 'policies') {
        payload = {
          check_in_time: form.check_in_time,
          check_out_time: form.check_out_time,
          cancellation_policy: form.cancellation_policy,
          child_policy: form.child_policy,
          pet_policy: form.pet_policy,
        };
      } else if (section === 'media') {
        payload = {
          cover_image_url: form.cover_image_url,
          images: form.images.filter(Boolean),
          videos: form.videos.filter(Boolean),
        };
      }

      await updateHotel(hotel.id, payload);
      toast.success('Saved!');
      loadHotel();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.new_password !== pwForm.confirm_password) { toast.error('Passwords do not match'); return; }
    if (pwForm.new_password.length < 8) { toast.error('Password must be at least 8 characters'); return; }
    setSavingPw(true);
    try {
      await changePassword({ current_password: pwForm.current_password, new_password: pwForm.new_password });
      toast.success('Password changed!');
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally { setSavingPw(false); }
  };

  const loadUpgradeRequests = async () => {
    try {
      const { data } = await getMyUpgradeRequests();
      setUpgradeRequests(data);
    } catch {
      // Upgrade history is supplementary and can be retried on the next load.
    }
  };

  const handleSubmitUpgrade = async () => {
    if (!upgradeCategory) { toast.error('Select a category'); return; }
    setSubmittingUpgrade(true);
    try {
      await requestCategoryUpgrade({
        requested_category: upgradeCategory,
        reason: upgradeReason.trim() || undefined,
      });
      toast.success('Upgrade request submitted! Admin will review it.');
      setShowUpgradeModal(false);
      setUpgradeCategory('');
      setUpgradeReason('');
      loadUpgradeRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit request');
    } finally {
      setSubmittingUpgrade(false);
    }
  };

  useEffect(() => {
    if (hotel?.market_category_locked) loadUpgradeRequests();
  }, [hotel]);

  const toggleAmenity = (categoryId, itemId) => {
    setForm(f => {
      const current = f.amenities_structured[categoryId] || [];
      const updated = current.includes(itemId)
        ? current.filter(id => id !== itemId)
        : [...current, itemId];
      return {
        ...f,
        amenities_structured: { ...f.amenities_structured, [categoryId]: updated },
      };
    });
  };

  const addImageUrl = () => setForm(f => ({ ...f, images: [...f.images, ''] }));
  const updateImage = (idx, val) => setForm(f => { const imgs = [...f.images]; imgs[idx] = val; return { ...f, images: imgs }; });
  const removeImage = (idx) => setForm(f => ({ ...f, images: f.images.filter((_, i) => i !== idx) }));
  const addVideoUrl = () => setForm(f => ({ ...f, videos: [...f.videos, ''] }));
  const updateVideo = (idx, val) => setForm(f => { const vids = [...f.videos]; vids[idx] = val; return { ...f, videos: vids }; });
  const removeVideo = (idx) => setForm(f => ({ ...f, videos: f.videos.filter((_, i) => i !== idx) }));

  if (loading) return <LoadingSpinner size="lg" />;

  // ═══ Create flow for new hotels ═══
  if (!hotel) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <PageHeader
          eyebrow="Onboarding"
          title="Create Hotel Profile"
          description="Set up your property to start receiving bookings"
        />
        <div className="card card-static overflow-hidden">
          <div className="bg-gradient-to-r from-[#071526] to-[#16365c] px-6 py-6">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-white/10 flex items-center justify-center">
                <Hotel size={24} className="text-white" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Property Details</h2>
                <p className="text-white/50 text-sm">Fill in your hotel information</p>
              </div>
            </div>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Hotel Name <span className="text-red-400">*</span></label>
              <input type="text" value={createForm.hotel_name} onChange={e => setCreateForm(f => ({ ...f, hotel_name: e.target.value }))}
                placeholder="e.g. Hotel Limewood Inn" className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[var(--text)] mb-1.5">City <span className="text-red-400">*</span></label>
                <input type="text" value={createForm.city} onChange={e => setCreateForm(f => ({ ...f, city: e.target.value }))}
                  placeholder="e.g. Srinagar" className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Contact Phone <span className="text-red-400">*</span></label>
                <input type="tel" value={createForm.contact_phone} onChange={e => setCreateForm(f => ({ ...f, contact_phone: e.target.value }))}
                  placeholder="+91 98765 43210" className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
              </div>
            </div>
            <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 text-xs text-blue-700">
              You can add full details, amenities, photos, and set your classification after creating the profile.
            </div>
            <Button onClick={handleCreate} loading={creating} className="w-full">
              <CheckCircle2 size={16} className="mr-1.5" /> Create Hotel Profile
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // ═══ Calculate live score ═══
  const liveScore = calculatePlatformScore({ ...hotel, ...form });
  // Track 1: Market tier (platform's own grading — shown on gauge)
  const suggestedMarketTier = getSuggestedMarketTier(liveScore.score);
  const suggestedMarketTierLabel = getMarketTierLabel(suggestedMarketTier);
  // Keep these for backward compat with other references
  const suggestedCategory = suggestedMarketTier;
  const suggestedFullCategory = suggestedMarketTier;
  const suggestedFullLabel = suggestedMarketTierLabel;
  // Track 2: HRACC (official declared by hotel)
  const declaredLabel = form.hotel_category ? getCategoryLabel(form.hotel_category) : null;
  const declaredSimplified = form.hotel_category ? getSimplifiedFromCategory(form.hotel_category) : null;
  const totalAmenities = Object.values(form.amenities_structured || {}).flat().length;
  const isMarketLocked = hotel?.market_category_locked || false;
  const isHraccLocked = hotel?.category_locked || false;
  const isLocked = isMarketLocked;
  const pendingUpgrade = upgradeRequests.find(r => r.status === 'pending');
  const marketCatInfo = form.market_category ? getMarketCategoryInfo(form.market_category) : null;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Your property"
        title="Hotel Profile"
        description="Manage your property details, amenities, policies, and media"
      />

      <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-5">
        {/* Section Nav */}
        <div className="card card-static p-3 h-fit lg:sticky lg:top-20">
          {SECTIONS.map(s => {
            const Icon = SECTION_ICONS[s.id];
            const isActive = activeSection === s.id;
            return (
              <button key={s.id} onClick={() => setActiveSection(s.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors text-left mb-0.5 ${
                  isActive ? 'bg-[var(--primary)] text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--surface-alt)]'
                }`}
              >
                <Icon size={16} />
                {s.label}
                {s.id === 'amenities' && totalAmenities > 0 && (
                  <span className={`ml-auto text-[11px] px-1.5 py-0.5 rounded-full ${isActive ? 'bg-white/20' : 'bg-[var(--primary)]/10 text-[var(--primary)]'}`}>
                    {totalAmenities}
                  </span>
                )}
                {s.id === 'rating' && liveScore.score > 0 && (
                  <span className={`ml-auto text-[11px] px-1.5 py-0.5 rounded-full font-bold ${isActive ? 'bg-white/20' : 'bg-amber-50 text-amber-700'}`}>
                    {liveScore.score}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div>
          {/* ── Hotel Details ── */}
          {activeSection === 'details' && (
            <div className="card card-static overflow-hidden">
              <div className="px-6 py-4 border-b border-[var(--border)]">
                <h2 className="text-lg font-semibold text-[var(--text)]">Hotel Details</h2>
                <p className="text-xs text-[var(--text-secondary)]">Basic information about your property</p>
              </div>
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Hotel Name</label>
                  <input type="text" value={form.hotel_name} onChange={e => setForm(f => ({ ...f, hotel_name: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.outbound_visible !== false} onChange={e => setForm(f => ({ ...f, outbound_visible: e.target.checked }))} />
                  Visible to outbound agents
                </label>

                {/* ═══ Accommodation Type (what the property IS) ═══ */}
                <div className="border border-[var(--border)] rounded-xl overflow-hidden">
                  <div className="px-4 py-3 bg-[var(--surface-alt)] border-b border-[var(--border)] flex items-center justify-between">
                    <div>
                      <label className="text-sm font-semibold text-[var(--text)]">Accommodation Type <span className="text-red-400">*</span></label>
                      <p className="text-[11px] text-[var(--text-secondary)]">What type of property is this?</p>
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
                      {ACCOMMODATION_TYPES.map(type => {
                        const isSelected = form.accommodation_type === type.value;
                        return (
                          <button key={type.value} type="button"
                            onClick={() => setForm(f => ({ ...f, accommodation_type: type.value }))}
                            className={`text-left px-3 py-3 rounded-lg border-2 transition-all ${
                              isSelected
                                ? 'border-[var(--primary)] bg-[var(--primary)]/5'
                                : 'border-[var(--border)] hover:border-[var(--primary)]/30'
                            }`}
                          >
                            <span className="text-lg block mb-1">{type.icon}</span>
                            <span className="text-xs font-bold text-[var(--text)] block">{type.label}</span>
                            <p className="text-[10px] text-[var(--text-secondary)] leading-tight mt-0.5">{type.description}</p>
                          </button>
                        );
                      })}
                    </div>
                    {!form.accommodation_type && (
                      <div className="mt-3 flex items-start gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-100">
                        <AlertTriangle size={14} className="text-amber-600 flex-shrink-0 mt-0.5" />
                        <p className="text-xs text-amber-700">Please select your accommodation type.</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* ═══ TRACK 1: Market Category (mandatory) ═══ */}
                <div className="border border-[var(--border)] rounded-xl overflow-hidden">
                  <div className="px-4 py-3 bg-[var(--surface-alt)] border-b border-[var(--border)] flex items-center justify-between">
                    <div>
                      <label className="text-sm font-semibold text-[var(--text)]">Market Category <span className="text-red-400">*</span></label>
                      <p className="text-[11px] text-[var(--text-secondary)]">How agents will find and categorize your hotel</p>
                    </div>
                    {isMarketLocked && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                        <Lock size={10} /> Locked
                      </span>
                    )}
                  </div>
                  <div className="p-4">
                    {isMarketLocked ? (
                      <>
                        <div className="flex items-center gap-3 px-4 py-3 rounded-lg border border-amber-200 bg-amber-50/50">
                          <Lock size={16} className="text-amber-600 flex-shrink-0" />
                          <div className="flex-1">
                            <p className="text-sm font-semibold text-[var(--text)]">{marketCatInfo?.label || hotel.market_category}</p>
                            <p className="text-[11px] text-[var(--text-secondary)]">{marketCatInfo?.description || ''}</p>
                          </div>
                          {marketCatInfo && (
                            <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: marketCatInfo.bg, color: marketCatInfo.color }}>
                              {marketCatInfo.label}
                            </span>
                          )}
                        </div>
                        {pendingUpgrade && (
                          <div className="mt-2 flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50 border border-blue-100">
                            <ArrowUpDown size={14} className="text-blue-600" />
                            <p className="text-xs text-blue-700">
                              Upgrade to <strong>{getMarketCategoryInfo(pendingUpgrade.requested_category)?.label || pendingUpgrade.requested_category}</strong> pending admin review
                            </p>
                          </div>
                        )}
                        {!pendingUpgrade && (
                          <button onClick={() => setShowUpgradeModal(true)}
                            className="mt-2 flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[var(--primary)] bg-[var(--primary)]/5 hover:bg-[var(--primary)]/10 transition-colors">
                            <ArrowUpDown size={14} /> Request Category Change
                          </button>
                        )}
                        {upgradeRequests.length > 0 && (
                          <div className="mt-3">
                            <p className="text-[11px] font-medium text-[var(--text-secondary)] mb-1.5">Change History</p>
                            <div className="space-y-1.5">
                              {upgradeRequests.slice(0, 3).map(req => (
                                <div key={req.id} className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-xs ${
                                  req.status === 'approved' ? 'bg-emerald-50 text-emerald-700' :
                                  req.status === 'rejected' ? 'bg-red-50 text-red-700' :
                                  'bg-blue-50 text-blue-700'
                                }`}>
                                  <span>{req.current_category} → {req.requested_category}</span>
                                  <span className="font-semibold capitalize">{req.status}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                          {MARKET_CATEGORIES.map(cat => {
                            const isSelected = form.market_category === cat.value;
                            return (
                              <button key={cat.value} type="button"
                                onClick={() => setForm(f => ({ ...f, market_category: cat.value }))}
                                className={`text-left px-3 py-3 rounded-lg border-2 transition-all ${
                                  isSelected
                                    ? 'border-[var(--primary)] bg-[var(--primary)]/5'
                                    : 'border-[var(--border)] hover:border-[var(--primary)]/30'
                                }`}
                              >
                                <span className="text-xs font-bold px-2 py-0.5 rounded-full inline-block mb-1.5" style={{ background: cat.bg, color: cat.color }}>
                                  {cat.label}
                                </span>
                                <p className="text-[11px] text-[var(--text-secondary)] leading-tight">{cat.description}</p>
                              </button>
                            );
                          })}
                        </div>
                        {form.market_category && (
                          <div className="mt-3 flex items-start gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-100">
                            <AlertTriangle size={14} className="text-amber-600 flex-shrink-0 mt-0.5" />
                            <p className="text-xs text-amber-700">
                              <strong>Choose carefully.</strong> Once saved, your market category will be locked.
                            </p>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* ═══ TRACK 2: HRACC Star Rating (optional) ═══ */}
                <div className="border border-[var(--border)] rounded-xl overflow-hidden">
                  <div className="px-4 py-3 bg-[var(--surface-alt)] border-b border-[var(--border)] flex items-center justify-between">
                    <div>
                      <label className="text-sm font-semibold text-[var(--text)]">HRACC Star Classification</label>
                      <p className="text-[11px] text-[var(--text-secondary)]">Optional — if your hotel has government star certification</p>
                    </div>
                    <span className="text-[10px] font-medium text-[var(--text-secondary)] bg-[var(--surface-alt)] px-2 py-0.5 rounded-full border border-[var(--border)]">
                      Optional
                    </span>
                  </div>
                  <div className="p-4">
                    {isHraccLocked ? (
                      <div className="flex items-center gap-3 px-4 py-3 rounded-lg border border-emerald-200 bg-emerald-50/50">
                        <Shield size={16} className="text-emerald-600 flex-shrink-0" />
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-[var(--text)]">{getCategoryLabel(hotel.hotel_category)}</p>
                          <p className="text-[11px] text-[var(--text-secondary)]">HRACC classification declared</p>
                        </div>
                        {/* FIX: Self-Declared — not Verified. Admin must verify, hotel cannot self-verify. */}
                        <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                          Self-Declared
                        </span>
                      </div>
                    ) : (
                      <>
                        <select value={form.hotel_category} onChange={e => setForm(f => ({ ...f, hotel_category: e.target.value }))}
                          className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-white">
                          <option value="">No HRACC classification</option>
                          {HOTEL_CATEGORIES.map(c => (
                            <option key={c.value} value={c.value}>{c.label}</option>
                          ))}
                        </select>
                        {form.hotel_category && (
                          <p className="text-[11px] text-[var(--text-secondary)] mt-2">
                            This is advisory. Amenity requirements will be shown on the Amenities tab. Admin may verify this claim.
                          </p>
                        )}
                      </>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Description</label>
                  <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                    placeholder="Describe your property — what makes it special?"
                    rows={4}
                    className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] resize-none" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[var(--text)] mb-1.5">City</label>
                    <input type="text" value={form.city} onChange={e => setForm(f => ({ ...f, city: e.target.value }))}
                      className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Area / Locality</label>
                    <input type="text" value={form.area} onChange={e => setForm(f => ({ ...f, area: e.target.value }))}
                      className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Full Address</label>
                  <input type="text" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Contact Phone</label>
                    <input type="tel" value={form.contact_phone} onChange={e => setForm(f => ({ ...f, contact_phone: e.target.value }))}
                      className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Contact Email</label>
                    <input type="email" value={form.contact_email} onChange={e => setForm(f => ({ ...f, contact_email: e.target.value }))}
                      className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
                  </div>
                </div>

                <div className="pt-2">
                  <Button onClick={() => handleSave('details')} loading={saving}><Save size={16} className="mr-1.5" /> Save Details</Button>
                </div>
              </div>
            </div>
          )}

          {/* ── Property Info ── */}
          {activeSection === 'property' && (
            <div className="card card-static overflow-hidden">
              <div className="px-6 py-4 border-b border-[var(--border)]">
                <h2 className="text-lg font-semibold text-[var(--text)]">Property Information</h2>
                <p className="text-xs text-[var(--text-secondary)]">Physical details about your property</p>
              </div>
              <div className="p-6 space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Total Rooms</label>
                    <input type="number" value={form.total_rooms} onChange={e => setForm(f => ({ ...f, total_rooms: e.target.value }))}
                      placeholder="e.g. 50" min="1"
                      className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Total Floors</label>
                    <input type="number" value={form.total_floors} onChange={e => setForm(f => ({ ...f, total_floors: e.target.value }))}
                      placeholder="e.g. 5" min="1"
                      className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Year Established</label>
                    <input type="number" value={form.year_established} onChange={e => setForm(f => ({ ...f, year_established: e.target.value }))}
                      placeholder="e.g. 2015" min="1900" max="2026"
                      className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Parking Capacity</label>
                    <input type="number" value={form.parking_capacity} onChange={e => setForm(f => ({ ...f, parking_capacity: e.target.value }))}
                      placeholder="e.g. 20 vehicles" min="0"
                      className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
                  </div>
                </div>

                {/* Accessibility */}
                <div className="border-t border-[var(--border)] pt-5">
                  <h3 className="text-sm font-semibold text-[var(--text)] mb-3 flex items-center gap-2">
                    <Accessibility size={16} className="text-blue-600" /> Accessibility
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { key: 'has_lift', label: 'Elevator / Lift' },
                      { key: 'has_wheelchair_access', label: 'Wheelchair Accessible' },
                      { key: 'has_ramp', label: 'Ramp Access' },
                    ].map(item => (
                      <label key={item.key} className={`flex items-center gap-3 px-4 py-3 rounded-lg border cursor-pointer transition-all ${
                        form[item.key] ? 'border-blue-400 bg-blue-50' : 'border-[var(--border)] hover:border-blue-200'
                      }`}>
                        <input type="checkbox" checked={form[item.key]} onChange={e => setForm(f => ({ ...f, [item.key]: e.target.checked }))}
                          className="w-4 h-4 text-blue-600 rounded" />
                        <span className="text-sm text-[var(--text)]">{item.label}</span>
                      </label>
                    ))}
                    <div>
                      <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Accessible Rooms</label>
                      <input type="number" value={form.accessible_rooms} onChange={e => setForm(f => ({ ...f, accessible_rooms: e.target.value }))}
                        placeholder="0" min="0"
                        className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
                    </div>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 text-xs text-blue-700">
                  These details help agents and contribute to your Platform Assessment score.
                </div>

                <Button onClick={() => handleSave('property')} loading={saving}><Save size={16} className="mr-1.5" /> Save Property Info</Button>
              </div>
            </div>
          )}

          {/* ── Amenities ── */}
          {activeSection === 'amenities' && (
            <div className="space-y-4">
              {/* Live Gauge + Stats */}
              <div className="card card-static overflow-hidden">
                <div className="flex items-center">
                  {/* Gauge */}
                  <div className="w-[220px] flex-shrink-0">
                    <div ref={gaugeRef} style={{ width: '220px', height: '150px' }} />
                  </div>
                  {/* Stats */}
                  <div className="flex-1 pr-6">
                    <h2 className="text-lg font-semibold text-[var(--text)] mb-1">Amenities & Facilities</h2>
                    <p className="text-xs text-[var(--text-secondary)] mb-3">Check amenities to see your score update in real-time</p>
                    <div className="flex items-center gap-3 flex-wrap">
                      {/* Amenity count */}
                      <div className="bg-[var(--primary)]/5 rounded-lg px-4 py-2 text-center">
                        <div className="text-xl font-bold text-[var(--primary)]">{totalAmenities}</div>
                        <div className="text-[10px] text-[var(--text-secondary)] font-medium">SELECTED</div>
                      </div>
                      {/* Platform score — internal weighted metric */}
                      <div className="bg-amber-50 rounded-lg px-4 py-2 text-center">
                        <div className="text-xl font-bold text-amber-700">{liveScore.score}</div>
                        <div className="text-[10px] text-amber-600 font-medium">PLATFORM SCORE</div>
                      </div>
                      {/* HRACC qualified level — purely checklist based, independent of platform score */}
                      <div className="bg-blue-50 rounded-lg px-4 py-2 text-center min-w-[90px]">
                        <div className="text-sm font-bold text-blue-700 leading-tight">
                          {suggestedMarketTierLabel}
                        </div>
                        <div className="text-[10px] text-blue-500 font-medium">MARKET TIER</div>
                      </div>
                      <div className="bg-emerald-50 rounded-lg px-4 py-2 text-center min-w-[90px]">
                        <div className="text-sm font-bold text-emerald-700 leading-tight">
                          {getCategoryLabel(getQualifiedHraccLevel(form.amenities_structured, form.total_rooms))}
                        </div>
                        <div className="text-[10px] text-emerald-600 font-medium">HRACC LEVEL</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* HRACC next-level guidance — driven by checklist qualification, not platform score */}
              {(() => {
                const qualifiedLevel = getQualifiedHraccLevel(form.amenities_structured, form.total_rooms);
                const nextLevel = getNextHraccLevel(qualifiedLevel);
                return (
                  <CategoryValidation
                    currentCategory={qualifiedLevel}
                    targetCategory={nextLevel}
                    amenitiesStructured={form.amenities_structured}
                    totalRooms={form.total_rooms}
                  />
                );
              })()}

              {AMENITY_CATEGORIES.map(category => {
                const selected = form.amenities_structured?.[category.id] || [];
                const CategoryIcon = AMENITY_ICONS[category.id] || AmDefault;

                return (
                  <div key={category.id} className="card card-static overflow-hidden">
                    <div className="px-6 py-3 border-b border-[var(--border)] flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="h-8 w-8 rounded-[10px] grid place-items-center flex-shrink-0"
                              style={{ background: 'var(--accent-muted)', border: '1px solid rgba(200,150,62,0.22)' }}>
                          <CategoryIcon size={16} weight="duotone" className="text-[var(--accent-text)]" />
                        </span>
                        <h3 className="text-sm font-semibold text-[var(--text)]">{category.label}</h3>
                      </div>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                        selected.length > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
                      }`}>
                        {selected.length} / {category.items.length}
                      </span>
                    </div>
                    <div className="p-4 grid grid-cols-2 lg:grid-cols-3 gap-2">
                      {category.items.map(item => {
                        const isSelected = selected.includes(item.id);
                        return (
                          <label key={item.id} className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border cursor-pointer transition-all text-sm ${
                            isSelected
                              ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                              : 'border-[var(--border)] text-[var(--text-secondary)] hover:border-emerald-200'
                          }`}>
                            <input type="checkbox" checked={isSelected} onChange={() => toggleAmenity(category.id, item.id)}
                              className="w-4 h-4 text-emerald-600 rounded" />
                            <span>{item.label}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              <Button onClick={() => handleSave('amenities')} loading={saving}><Save size={16} className="mr-1.5" /> Save Amenities & Update Score</Button>
            </div>
          )}

          {/* ── Platform Rating ── */}
          {activeSection === 'rating' && (
            <div className="space-y-4">
              <div className="card card-static overflow-hidden">
                <div className="bg-gradient-to-r from-[#071526] to-[#16365c] px-6 py-6">
                  <h2 className="text-lg font-bold text-white mb-1">Platform Assessment</h2>
                  <p className="text-white/50 text-sm">Auto-calculated based on your amenities, property details, and profile completeness</p>
                </div>
                <div className="p-6">
                  <div className="flex items-center gap-8 mb-6">
                    <div className="text-center">
                      <div className="text-5xl font-bold text-[var(--primary)]">{liveScore.score}</div>
                      <div className="text-xs text-[var(--text-secondary)] mt-1">out of 5.0</div>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-sm font-medium text-[var(--text)]">Platform suggests:</span>
                        <span className="text-sm font-bold px-3 py-1 rounded-full bg-[var(--primary)]/10 text-[var(--primary)]">
                          {suggestedMarketTierLabel}
                        </span>
                      </div>
                      {declaredLabel && suggestedFullCategory !== form.hotel_category && (
                        <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50 px-3 py-2 rounded-lg">
                          <AlertTriangle size={14} />
                          Your declared classification ({declaredLabel}) differs from the platform assessment ({suggestedFullLabel}).
                          The admin team may review this.
                        </div>
                      )}
                      {declaredLabel && suggestedFullCategory === form.hotel_category && (
                        <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 px-3 py-2 rounded-lg">
                          <CheckCircle2 size={14} />
                          Your declared classification matches the platform assessment.
                        </div>
                      )}
                      {!form.hotel_category && (
                        <p className="text-xs text-[var(--text-secondary)]">
                          Set your hotel classification in "Hotel Details" to see how it compares.
                        </p>
                      )}
                    </div>
                  </div>

                  <h3 className="text-sm font-semibold text-[var(--text)] mb-3">Score Breakdown</h3>
                  <div className="space-y-2.5">
                    {AMENITY_CATEGORIES.map(cat => {
                      const catScore = liveScore.breakdown[cat.id] || 0;
                      const percent = (catScore / 5) * 100;
                      return (
                        <div key={cat.id}>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="text-[var(--text-secondary)]">{cat.label} ({Math.round(cat.weight * 100)}%)</span>
                            <span className="font-semibold text-[var(--text)]">{catScore} / 5.0</span>
                          </div>
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full rounded-full bg-gradient-to-r from-[var(--primary)] to-[var(--primary-light)] transition-all" style={{ width: `${percent}%` }} />
                          </div>
                        </div>
                      );
                    })}
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-[var(--text-secondary)]">Profile Completeness (10%)</span>
                        <span className="font-semibold text-[var(--text)]">{liveScore.breakdown.completeness || 0} / 5.0</span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${((liveScore.breakdown.completeness || 0) / 5) * 100}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 bg-blue-50 border border-blue-100 rounded-lg p-4 text-xs text-blue-700">
                    <p className="font-semibold mb-1">How to improve your score</p>
                    <p>Add more amenities, complete your property details, upload photos, and fill in all policies. The score updates automatically when you save.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── Location ── */}
          {activeSection === 'location' && (
            <div className="card card-static overflow-hidden">
              <div className="px-6 py-4 border-b border-[var(--border)]">
                <h2 className="text-lg font-semibold text-[var(--text)]">Location</h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">Click on the map to drop a pin, or type coordinates manually</p>
              </div>
              <div className="p-6 space-y-4">

                {/* Coordinate inputs */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Latitude</label>
                    <input
                      type="number"
                      step="0.000001"
                      value={form.latitude}
                      onChange={e => setForm(f => ({ ...f, latitude: e.target.value }))}
                      placeholder="e.g. 34.0837"
                      className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Longitude</label>
                    <input
                      type="number"
                      step="0.000001"
                      value={form.longitude}
                      onChange={e => setForm(f => ({ ...f, longitude: e.target.value }))}
                      placeholder="e.g. 74.7973"
                      className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                    />
                  </div>
                </div>

                {/* Info tip */}
                <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-blue-50 border border-blue-100">
                  <Info size={14} className="text-blue-500 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-blue-700">
                    <strong>Click anywhere on the map</strong> to drop your pin, or find coordinates on Google Maps by right-clicking your location.
                    The pin updates live as you type.
                  </p>
                </div>

                {/* Map */}
                <div className="rounded-xl overflow-hidden border border-[var(--border)]" style={{ height: '380px', zIndex: 0 }}>
                  <MapContainer
                    center={
                      form.latitude && form.longitude
                        ? [Number(form.latitude), Number(form.longitude)]
                        : [34.0837, 74.7973] // Default: Srinagar city center
                    }
                    zoom={form.latitude && form.longitude ? 15 : 12}
                    style={{ height: '100%', width: '100%' }}
                    key={`${form.latitude}-${form.longitude}`}
                  >
                    <TileLayer
                      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <MapClickHandler
                      onMapClick={(lat, lng) => {
                        setForm(f => ({
                          ...f,
                          latitude: lat.toFixed(6),
                          longitude: lng.toFixed(6),
                        }));
                      }}
                    />
                    {form.latitude && form.longitude && (
                      <Marker position={[Number(form.latitude), Number(form.longitude)]} />
                    )}
                  </MapContainer>
                </div>

                {form.latitude && form.longitude && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-100">
                    <CheckCircle2 size={14} className="text-emerald-600 flex-shrink-0" />
                    <p className="text-xs text-emerald-700 font-medium">
                      Pin set at {Number(form.latitude).toFixed(6)}, {Number(form.longitude).toFixed(6)}
                    </p>
                  </div>
                )}

                <Button onClick={() => handleSave('location')} loading={saving}>
                  <Save size={16} className="mr-1.5" /> Save Location
                </Button>
              </div>
            </div>
          )}

          {/* ── Policies ── */}
          {activeSection === 'policies' && (
            <div className="card card-static overflow-hidden">
              <div className="px-6 py-4 border-b border-[var(--border)]">
                <h2 className="text-lg font-semibold text-[var(--text)]">Check-in/out & Policies</h2>
              </div>
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Check-in Time</label>
                    <input type="time" value={form.check_in_time} onChange={e => setForm(f => ({ ...f, check_in_time: e.target.value }))}
                      className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Check-out Time</label>
                    <input type="time" value={form.check_out_time} onChange={e => setForm(f => ({ ...f, check_out_time: e.target.value }))}
                      className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Cancellation Policy</label>
                  <textarea value={form.cancellation_policy} onChange={e => setForm(f => ({ ...f, cancellation_policy: e.target.value }))}
                    placeholder="e.g. Free cancellation up to 48 hours before check-in..." rows={3}
                    className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] resize-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Child Policy</label>
                  <textarea value={form.child_policy} onChange={e => setForm(f => ({ ...f, child_policy: e.target.value }))}
                    placeholder="e.g. Children under 5 stay free..." rows={2}
                    className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] resize-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Pet Policy</label>
                  <textarea value={form.pet_policy} onChange={e => setForm(f => ({ ...f, pet_policy: e.target.value }))}
                    placeholder="e.g. Pets not allowed / Pets welcome with prior notice..." rows={2}
                    className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] resize-none" />
                </div>
                <Button onClick={() => handleSave('policies')} loading={saving}><Save size={16} className="mr-1.5" /> Save Policies</Button>
              </div>
            </div>
          )}

          {/* ── Media ── */}
          {activeSection === 'media' && (
            <div className="card card-static overflow-hidden">
              <div className="px-6 py-4 border-b border-[var(--border)]">
                <h2 className="text-lg font-semibold text-[var(--text)]">Photos & Videos</h2>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">Upload photos directly or paste image URLs. Max 10MB per image.</p>
              </div>
              <div className="p-6 space-y-6">

                {/* Cover Image */}
                <div>
                  <label className="block text-sm font-medium text-[var(--text)] mb-2">Cover Image</label>
                  {form.cover_image_url && (
                    <div className="relative mb-3 rounded-xl overflow-hidden" style={{ height: '180px' }}>
                      <img src={form.cover_image_url} alt="Cover" className="w-full h-full object-cover" />
                      <button
                        onClick={() => setForm(f => ({ ...f, cover_image_url: '' }))}
                        className="absolute top-2 right-2 h-7 w-7 rounded-full bg-black/50 flex items-center justify-center text-white hover:bg-black/70 transition-colors"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  )}
                  <div className="flex gap-2">
                    {/* Upload button */}
                    <label className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 border-dashed cursor-pointer transition-colors text-sm font-medium flex-1 justify-center ${uploadingCover ? 'opacity-50 cursor-not-allowed' : 'border-[var(--primary)]/30 text-[var(--primary)] hover:border-[var(--primary)] hover:bg-[var(--primary)]/5'}`}>
                      <Upload size={16} />
                      {uploadingCover ? 'Uploading...' : 'Upload Cover Photo'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        disabled={uploadingCover}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setUploadingCover(true);
                          try {
                            const res = await uploadImage(file);
                            setForm(f => ({ ...f, cover_image_url: res.data.url }));
                            toast.success('Cover photo uploaded!');
                          } catch (err) {
                            toast.error(err.response?.data?.message || 'Upload failed');
                          } finally {
                            setUploadingCover(false);
                            e.target.value = '';
                          }
                        }}
                      />
                    </label>
                    {/* Or paste URL */}
                    <input
                      type="url"
                      value={form.cover_image_url}
                      onChange={e => setForm(f => ({ ...f, cover_image_url: e.target.value }))}
                      placeholder="or paste URL..."
                      className="flex-1 px-3 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                    />
                  </div>
                </div>

                {/* Gallery Photos */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <label className="block text-sm font-medium text-[var(--text)]">Gallery Photos</label>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">Upload up to 10 photos at once</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {/* Multi-upload */}
                      <label className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${uploadingPhotos ? 'opacity-50 cursor-not-allowed bg-gray-100 text-gray-400' : 'bg-[var(--primary)] text-white hover:bg-[var(--primary-light)]'}`}>
                        <Upload size={13} />
                        {uploadingPhotos ? 'Uploading...' : 'Upload Photos'}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          className="hidden"
                          disabled={uploadingPhotos}
                          onChange={async (e) => {
                            const files = Array.from(e.target.files || []);
                            if (files.length === 0) return;
                            if (files.length > 10) { toast.error('Max 10 photos at once'); return; }
                            setUploadingPhotos(true);
                            try {
                              const res = await uploadImages(files);
                              const newUrls = res.data.files.map(f => f.url);
                              setForm(f => ({ ...f, images: [...f.images, ...newUrls] }));
                              toast.success(`${newUrls.length} photo${newUrls.length > 1 ? 's' : ''} uploaded!`);
                            } catch (err) {
                              toast.error(err.response?.data?.message || 'Upload failed');
                            } finally {
                              setUploadingPhotos(false);
                              e.target.value = '';
                            }
                          }}
                        />
                      </label>
                      <button onClick={addImageUrl} className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-alt)] transition-colors">
                        <Plus size={13} /> Add URL
                      </button>
                    </div>
                  </div>

                  {form.images.length === 0 ? (
                    <label className={`block border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${uploadingPhotos ? 'opacity-50' : 'border-[var(--border)] hover:border-[var(--primary)]/40 hover:bg-[var(--primary)]/3'}`}>
                      <Camera size={32} className="mx-auto text-[var(--text-secondary)] mb-3" />
                      <p className="text-sm font-medium text-[var(--text)] mb-1">Drop photos here or click to upload</p>
                      <p className="text-xs text-[var(--text-secondary)]">JPEG, PNG, WebP · Max 10MB each</p>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        className="hidden"
                        disabled={uploadingPhotos}
                        onChange={async (e) => {
                          const files = Array.from(e.target.files || []);
                          if (files.length === 0) return;
                          setUploadingPhotos(true);
                          try {
                            const res = await uploadImages(files);
                            const newUrls = res.data.files.map(f => f.url);
                            setForm(f => ({ ...f, images: [...f.images, ...newUrls] }));
                            toast.success(`${newUrls.length} photo${newUrls.length > 1 ? 's' : ''} uploaded!`);
                          } catch (err) {
                            toast.error(err.response?.data?.message || 'Upload failed');
                          } finally {
                            setUploadingPhotos(false);
                            e.target.value = '';
                          }
                        }}
                      />
                    </label>
                  ) : (
                    <div className="space-y-2">
                      {/* Photo grid preview */}
                      <div className="grid grid-cols-3 lg:grid-cols-4 gap-2 mb-3">
                        {form.images.filter(Boolean).map((img, idx) => (
                          <div key={idx} className="relative rounded-lg overflow-hidden aspect-video bg-[var(--surface-alt)]">
                            <img src={img} alt="" className="w-full h-full object-cover" onError={e => { e.target.style.display = 'none'; }} />
                            <button
                              onClick={() => removeImage(idx)}
                              className="absolute top-1 right-1 h-6 w-6 rounded-full bg-black/50 flex items-center justify-center text-white hover:bg-black/70 transition-colors"
                            >
                              <X size={11} />
                            </button>
                          </div>
                        ))}
                      </div>
                      {/* URL inputs for manual editing */}
                      {form.images.map((img, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            className="flex-1 px-3 py-2 rounded-lg border border-[var(--border)] text-xs focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-[var(--text-secondary)]"
                            placeholder="https://example.com/photo.jpg"
                            value={img}
                            onChange={e => updateImage(idx, e.target.value)}
                          />
                          <button onClick={() => removeImage(idx)} className="p-1.5 text-red-400 hover:text-red-600 flex-shrink-0"><X size={15} /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Videos — URL only (Cloudinary video is paid) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <label className="block text-sm font-medium text-[var(--text)]">Videos</label>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">Paste YouTube or Vimeo links</p>
                    </div>
                    <button onClick={addVideoUrl} className="text-xs font-medium text-[var(--primary)] flex items-center gap-1 hover:underline"><Plus size={14} /> Add video URL</button>
                  </div>
                  {form.videos.length === 0 ? (
                    <div className="border-2 border-dashed border-[var(--border)] rounded-xl p-6 text-center">
                      <Video size={24} className="mx-auto text-[var(--text-secondary)] mb-2" />
                      <p className="text-sm text-[var(--text-secondary)]">No videos added</p>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">Paste a YouTube or Vimeo link</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {form.videos.map((vid, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            className="flex-1 px-3 py-2 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                            placeholder="https://youtube.com/watch?v=..."
                            value={vid}
                            onChange={e => updateVideo(idx, e.target.value)}
                          />
                          <button onClick={() => removeVideo(idx)} className="p-1.5 text-red-400 hover:text-red-600"><X size={16} /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <Button onClick={() => handleSave('media')} loading={saving}><Save size={16} className="mr-1.5" /> Save Media</Button>
              </div>
            </div>
          )}

          {/* ── Verification Documents ── */}
          {activeSection === 'verification' && (
            <div className="space-y-5">
              {/* Admin-only notice */}
              <div className="flex items-start gap-3 px-4 py-3 rounded-xl" style={{ background: 'var(--info-bg)', border: '1px solid rgba(26,58,92,0.15)' }}>
                <ShieldCheck size={16} className="text-[var(--primary)] flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[var(--text)]">Admin Review Only</p>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    These documents are never shown to agents. They are reviewed by our admin team to verify your HRACC classification,
                    amenity claims, and operating licenses before awarding verified badges.
                  </p>
                </div>
              </div>

              {/* Geo-tagged verification photos */}
              <div className="card card-static overflow-hidden">
                <div className="px-6 py-4 border-b border-[var(--border)]">
                  <h2 className="text-sm font-semibold text-[var(--text)]">Geo-tagged Property Photos</h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Photos proving amenities exist — pool, fire extinguishers, HRACC certificate on wall, restaurant, etc.
                    Use your phone camera with location services enabled so GPS coordinates are embedded in the photo.
                  </p>
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs text-[var(--text-secondary)]">{form.geo_verification_photos?.length || 0} photos uploaded</span>
                    <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors bg-[var(--primary)] text-white hover:bg-[var(--primary-light)]">
                      <Upload size={13} />
                      Upload Geo Photos
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/heic"
                        multiple
                        className="hidden"
                        onChange={async (e) => {
                          const files = Array.from(e.target.files || []);
                          if (!files.length) return;
                          try {
                            const { uploadImages } = await import('../../api/upload');
                            const res = await uploadImages(files, 'hotels/verification');
                            const newUrls = res.data.files.map(f => f.url);
                            setForm(f => ({ ...f, geo_verification_photos: [...(f.geo_verification_photos || []), ...newUrls] }));
                            toast.success(`${newUrls.length} verification photo${newUrls.length > 1 ? 's' : ''} uploaded`);
                          } catch (err) {
                            toast.error('Upload failed');
                          }
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                  {(!form.geo_verification_photos || form.geo_verification_photos.length === 0) ? (
                    <div className="border-2 border-dashed border-[var(--border)] rounded-xl p-8 text-center">
                      <Camera size={28} className="mx-auto text-[var(--text-secondary)] mb-2" />
                      <p className="text-sm font-medium text-[var(--text)]">No verification photos yet</p>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">Upload photos with GPS location enabled on your phone</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 lg:grid-cols-4 gap-2">
                      {form.geo_verification_photos.map((url, idx) => (
                        <div key={idx} className="relative rounded-lg overflow-hidden aspect-video bg-[var(--surface-alt)]">
                          <img src={url} alt="" className="w-full h-full object-cover" onError={e => { e.target.style.display='none'; }} />
                          <button
                            onClick={() => setForm(f => ({ ...f, geo_verification_photos: f.geo_verification_photos.filter((_, i) => i !== idx) }))}
                            className="absolute top-1 right-1 h-6 w-6 rounded-full bg-black/50 flex items-center justify-center text-white hover:bg-black/70"
                          >
                            <X size={11} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* NOC / License Documents */}
              <div className="card card-static overflow-hidden">
                <div className="px-6 py-4 border-b border-[var(--border)]">
                  <h2 className="text-sm font-semibold text-[var(--text)]">Operating Licenses & NOC Documents</h2>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Upload scanned copies of your licenses and NOCs. These are mandatory for verified badge approval.
                  </p>
                </div>
                <div className="p-5 space-y-3">
                  {[
                    { type: 'trade_license',    label: 'Trade License' },
                    { type: 'fire_noc',         label: 'Fire Department NOC' },
                    { type: 'health_noc',       label: 'Health NOC' },
                    { type: 'fssai_license',    label: 'FSSAI Food License' },
                    { type: 'gst_registration', label: 'GST Registration' },
                    { type: 'hracc_certificate', label: 'HRACC Certificate' },
                    { type: 'pollution_consent', label: 'Pollution Control Consent' },
                    { type: 'other',            label: 'Other Document' },
                  ].map(docType => {
                    const uploaded = (form.verification_documents || []).find(d => d.type === docType.type);
                    return (
                      <div key={docType.type} className="flex items-center justify-between px-4 py-3 rounded-lg border border-[var(--border)]"
                        style={{ background: uploaded ? 'var(--success-bg)' : 'white' }}>
                        <div className="flex items-center gap-3 min-w-0">
                          {uploaded
                            ? <CheckCircle2 size={16} className="text-[var(--success)] flex-shrink-0" />
                            : <div className="h-4 w-4 rounded-full border-2 border-[var(--border)] flex-shrink-0" />
                          }
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[var(--text)]">{docType.label}</p>
                            {uploaded && (
                              <a href={uploaded.url} target="_blank" rel="noreferrer"
                                className="text-xs text-[var(--primary)] hover:underline truncate block">
                                View uploaded document ↗
                              </a>
                            )}
                          </div>
                        </div>
                        <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ml-3 flex-shrink-0"
                          style={{
                            background: uploaded ? 'var(--surface-alt)' : 'var(--primary)',
                            color: uploaded ? 'var(--text-secondary)' : 'white',
                          }}>
                          <Upload size={12} />
                          {uploaded ? 'Replace' : 'Upload'}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,application/pdf"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              try {
                                const { uploadImage } = await import('../../api/upload');
                                const res = await uploadImage(file);
                                const newDoc = {
                                  type: docType.type,
                                  label: docType.label,
                                  url: res.data.url,
                                  public_id: res.data.public_id,
                                  uploaded_at: new Date().toISOString(),
                                };
                                setForm(f => ({
                                  ...f,
                                  verification_documents: [
                                    ...(f.verification_documents || []).filter(d => d.type !== docType.type),
                                    newDoc,
                                  ],
                                }));
                                toast.success(`${docType.label} uploaded`);
                              } catch (err) {
                                toast.error('Upload failed');
                              }
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    );
                  })}
                </div>
              </div>

              <Button onClick={() => handleSave('verification')} loading={saving}>
                <Save size={16} className="mr-1.5" /> Save Verification Documents
              </Button>
            </div>
          )}

          {/* ── Account Settings ── */}
          {activeSection === 'account' && (
            <div className="space-y-5">
              <div className="card card-static overflow-hidden">
                <div className="px-6 py-4 border-b border-[var(--border)]">
                  <h2 className="text-lg font-semibold text-[var(--text)]">Account Information</h2>
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div><p className="text-xs font-medium text-[var(--text-secondary)] mb-1">Name</p><p className="text-sm font-medium text-[var(--text)]">{user?.name}</p></div>
                    <div><p className="text-xs font-medium text-[var(--text-secondary)] mb-1">Email</p><p className="text-sm font-medium text-[var(--text)]">{user?.email}</p></div>
                    <div><p className="text-xs font-medium text-[var(--text-secondary)] mb-1">Role</p><p className="text-sm font-medium text-[var(--text)] capitalize">{user?.role}</p></div>
                    <div>
                      <p className="text-xs font-medium text-[var(--text-secondary)] mb-1">Verification</p>
                      {user?.is_verified ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full"><CheckCircle2 size={12} /> Verified</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full"><AlertTriangle size={12} /> Pending</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              <div className="card card-static overflow-hidden">
                <div className="px-6 py-4 border-b border-[var(--border)]">
                  <h2 className="text-lg font-semibold text-[var(--text)]">Change Password</h2>
                </div>
                <div className="p-6">
                  <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
                    <Input label="Current Password" type={showPw ? 'text' : 'password'} value={pwForm.current_password}
                      onChange={e => setPwForm({ ...pwForm, current_password: e.target.value })} required />
                    <Input label="New Password" type={showPw ? 'text' : 'password'} value={pwForm.new_password}
                      onChange={e => setPwForm({ ...pwForm, new_password: e.target.value })} required />
                    <Input label="Confirm New Password" type={showPw ? 'text' : 'password'} value={pwForm.confirm_password}
                      onChange={e => setPwForm({ ...pwForm, confirm_password: e.target.value })} required />
                    <button type="button" onClick={() => setShowPw(!showPw)}
                      className="text-xs text-[var(--text-secondary)] flex items-center gap-1 hover:text-[var(--text)]">
                      {showPw ? <EyeOff size={14} /> : <Eye size={14} />} {showPw ? 'Hide' : 'Show'} passwords
                    </button>
                    <Button type="submit" loading={savingPw}><Lock size={16} className="mr-1.5" /> Change Password</Button>
                  </form>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ═══ Upgrade Request Modal ═══ */}
      {showUpgradeModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[1000] p-4">
          <div className="bg-white rounded-2xl w-[480px] max-w-full overflow-hidden">
            <div className="bg-gradient-to-r from-[#071526] to-[#16365c] px-6 py-4">
              <h3 className="text-white font-bold text-lg">Request Category Upgrade</h3>
              <p className="text-white/50 text-sm">Submit a request to change your hotel classification</p>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <p className="text-xs text-[var(--text-secondary)] mb-1">Current Market Category</p>
                <p className="text-sm font-semibold text-[var(--text)]">
                  {getMarketCategoryInfo(hotel?.market_category)?.label || hotel?.market_category || 'Not set'}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Requested Category</label>
                <select value={upgradeCategory} onChange={e => setUpgradeCategory(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-white"
                >
                  <option value="">Select new category</option>
                  {MARKET_CATEGORIES.filter(c => c.value !== (hotel?.market_category || '')).map(c => (
                    <option key={c.value} value={c.value}>{c.label} — {c.description}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Reason (optional)</label>
                <textarea value={upgradeReason} onChange={e => setUpgradeReason(e.target.value)}
                  placeholder="Why do you believe your hotel qualifies for this category? (e.g., recent renovations, new facilities added)"
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] resize-none"
                />
              </div>

              {liveScore.score > 0 && (
                <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 text-xs text-blue-700">
                  Your current platform score is <strong>{liveScore.score}/5.0</strong> — Platform tier: <strong>{suggestedMarketTierLabel}</strong>.
                  This will be shared with the admin for review.
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button onClick={() => { setShowUpgradeModal(false); setUpgradeCategory(''); setUpgradeReason(''); }}
                  className="flex-1 py-2.5 bg-gray-100 text-[var(--text)] rounded-lg font-medium text-sm hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <Button onClick={handleSubmitUpgrade} loading={submittingUpgrade} className="flex-1">
                  <ArrowUpDown size={16} className="mr-1.5" /> Submit Request
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
