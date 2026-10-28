import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createBooking } from '../../api/agentBookings';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Select from '../../components/Select';
import platform from '../../config/platform';
import {
  ArrowLeft, MapPin, Star, BedDouble, Calendar, Users,
  Clock, CheckCircle2, User, Phone, Mail, MessageSquare, ShieldCheck
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/PageHeader';

const MEAL_PLANS = [
  { value: 'EP', label: 'EP — Room Only' },
  { value: 'CP', label: 'CP — Bed & Breakfast' },
  { value: 'MAP', label: 'MAP — Half Board' },
  { value: 'AP', label: 'AP — Full Board' },
];

const OCCUPANCY_TYPES = [
  { value: 'single', label: 'Single (1 Adult)' },
  { value: 'double', label: 'Double (2 Adults)' },
  { value: 'triple', label: 'Triple (3 Adults)' },
];

export default function BookingCreatePage() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    meal_plan: 'EP',
    occupancy_type: 'double',
    guest_name: '',
    guest_phone: '',
    guest_email: '',
    special_requests: '',
    extra_beds: 0,
    children_with_bed: 0,
    children_no_bed: 0,
    infants: 0,
  });

  useEffect(() => {
    const stored = sessionStorage.getItem('selectedRoom');
    if (!stored) {
      toast.error('No room selected. Please search again.');
      navigate('/agent/search');
      return;
    }
    const parsed = JSON.parse(stored);
    setSelected(parsed);
    setForm(prev => ({
      ...prev,
      meal_plan: parsed.room_type?.meal_plan || parsed.meal_plan || parsed.rate_plan?.meal_plan || parsed.pricing?.meal_plan || 'EP',
      occupancy_type: parsed.room_type?.occupancy_type || parsed.occupancy_type || parsed.rate_plan?.occupancy_type || parsed.pricing?.occupancy_type || 'double',
    }));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selected) return;

    setSaving(true);
    try {
      const payload = {
        room_type_id: selected.room_type.id,
        check_in: selected.search.check_in,
        check_out: selected.search.check_out,
        rooms: selected.search.rooms,
        meal_plan: form.meal_plan,
        occupancy_type: form.occupancy_type,
        guest_name: form.guest_name,
        guest_phone: form.guest_phone,
        guest_email: form.guest_email || undefined,
        special_requests: form.special_requests || undefined,
        extra_beds: Number(form.extra_beds) || 0,
        children_with_bed: Number(form.children_with_bed) || 0,
        children_no_bed: Number(form.children_no_bed) || 0,
        infants: Number(form.infants) || 0,
      };

      const res = await createBooking(payload);
      sessionStorage.removeItem('selectedRoom');
      toast.success(`Booking hold created! Ref: ${res.data.booking_ref}`);
      navigate('/agent/bookings');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create booking');
    } finally {
      setSaving(false);
    }
  };

  if (!selected) return <div className="py-12 text-center text-[var(--text-secondary)]">Loading...</div>;

  const { hotel, room_type, availability, search } = selected;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back */}
      <button
        onClick={() => navigate('/agent/search')}
        className="flex items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors"
      >
        <ArrowLeft size={16} /> Back to search results
      </button>

      <PageHeader
        eyebrow="New booking"
        title="Create Booking"
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5">
        {/* Form */}
        <div className="space-y-5">
          {/* Hotel summary card */}
          <div className="card card-static p-5">
            <div className="flex items-start gap-3 mb-4">
              <div className="h-11 w-11 rounded-lg bg-[var(--primary)]/10 flex items-center justify-center flex-shrink-0">
                <BedDouble size={20} className="text-[var(--primary)]" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-[var(--text)]">{hotel.name}</h3>
                <div className="flex items-center gap-2 mt-0.5">
                  <div className="flex gap-0.5">
                    {Array.from({ length: hotel.star_rating }, (_, i) => (
                      <Star key={i} size={11} className="text-yellow-400 fill-yellow-400" />
                    ))}
                  </div>
                  <span className="text-xs text-[var(--text-secondary)]">
                    <MapPin size={11} className="inline" /> {hotel.area || hotel.city}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
              <div className="bg-[var(--surface-alt)] rounded-lg p-2.5">
                <p className="text-xs text-[var(--text-secondary)]">Room Type</p>
                <p className="text-sm font-semibold text-[var(--text)]">{room_type.name}</p>
              </div>
              <div className="bg-[var(--surface-alt)] rounded-lg p-2.5">
                <p className="text-xs text-[var(--text-secondary)]">Dates</p>
                <p className="text-sm font-semibold text-[var(--text)]">{platform.formatDateShort(search.check_in)} → {platform.formatDateShort(search.check_out)}</p>
              </div>
              <div className="bg-[var(--surface-alt)] rounded-lg p-2.5">
                <p className="text-xs text-[var(--text-secondary)]">Nights</p>
                <p className="text-sm font-semibold text-[var(--text)]">{availability.nights}</p>
              </div>
              <div className="bg-[var(--surface-alt)] rounded-lg p-2.5">
                <p className="text-xs text-[var(--text-secondary)]">Rooms</p>
                <p className="text-sm font-semibold text-[var(--text)]">{search.rooms}</p>
              </div>
            </div>
          </div>

          {/* Guest Details */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="card card-static p-5">
              <h3 className="text-sm font-semibold text-[var(--text)] mb-4 flex items-center gap-2">
                <User size={16} className="text-[var(--primary)]" /> Guest Details
              </h3>
              <div className="space-y-4">
                <Input
                  label="Guest Name"
                  placeholder="Full name as per ID"
                  value={form.guest_name}
                  onChange={e => setForm({ ...form, guest_name: e.target.value })}
                  required
                />
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    label="Phone"
                    placeholder="+91 98765 43210"
                    value={form.guest_phone}
                    onChange={e => setForm({ ...form, guest_phone: e.target.value })}
                    required
                  />
                  <Input
                    label="Email (optional)"
                    type="email"
                    placeholder="guest@email.com"
                    value={form.guest_email}
                    onChange={e => setForm({ ...form, guest_email: e.target.value })}
                  />
                </div>
              </div>
            </div>

            {/* Room Configuration */}
            <div className="card card-static p-5">
              <h3 className="text-sm font-semibold text-[var(--text)] mb-4 flex items-center gap-2">
                <BedDouble size={16} className="text-[var(--primary)]" /> Room Configuration
              </h3>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <Select
                    label="Meal Plan"
                    value={form.meal_plan}
                    onChange={e => setForm({ ...form, meal_plan: e.target.value })}
                  >
                    {MEAL_PLANS.map(mp => (
                      <option key={mp.value} value={mp.value}>{mp.label}</option>
                    ))}
                  </Select>
                  <Select
                    label="Occupancy"
                    value={form.occupancy_type}
                    onChange={e => setForm({ ...form, occupancy_type: e.target.value })}
                  >
                    {OCCUPANCY_TYPES.map(ot => (
                      <option key={ot.value} value={ot.value}>{ot.label}</option>
                    ))}
                  </Select>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <Input
                    label="Extra Beds"
                    type="number"
                    min="0"
                    value={form.extra_beds}
                    onChange={e => setForm({ ...form, extra_beds: e.target.value })}
                  />
                  <Input
                    label="Children (w/ bed)"
                    type="number"
                    min="0"
                    value={form.children_with_bed}
                    onChange={e => setForm({ ...form, children_with_bed: e.target.value })}
                  />
                  <Input
                    label="Children (no bed)"
                    type="number"
                    min="0"
                    value={form.children_no_bed}
                    onChange={e => setForm({ ...form, children_no_bed: e.target.value })}
                  />
                  <Input
                    label="Infants"
                    type="number"
                    min="0"
                    value={form.infants}
                    onChange={e => setForm({ ...form, infants: e.target.value })}
                  />
                </div>
              </div>
            </div>

            {/* Special Requests */}
            <div className="card card-static p-5">
              <h3 className="text-sm font-semibold text-[var(--text)] mb-4 flex items-center gap-2">
                <MessageSquare size={16} className="text-[var(--primary)]" /> Special Requests
              </h3>
              <textarea
                className="w-full px-3 py-2 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] resize-none"
                rows={3}
                placeholder="e.g. Early check-in required, honeymoon couple, lake-facing room preferred..."
                value={form.special_requests}
                onChange={e => setForm({ ...form, special_requests: e.target.value })}
              />
            </div>

            <Button type="submit" loading={saving} size="lg" className="w-full">
              <CheckCircle2 size={18} className="mr-2" />
              Hold & Create Booking
            </Button>
            <p className="text-xs text-[var(--text-secondary)] text-center">
              This creates a held booking. You'll need to confirm it before the hold expires.
            </p>
          </form>
        </div>

        {/* Price Summary Sidebar */}
        <div className="space-y-4">
          <div className="card card-static p-5 lg:sticky lg:top-20">
            <h3 className="text-sm font-semibold text-[var(--text)] mb-4">Price Summary</h3>

            <div className="space-y-3 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-[var(--text-secondary)]">Base rate</span>
                <span className="text-[var(--text)]">{platform.formatCurrency(room_type.base_price)}/night</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--text-secondary)]">Rooms</span>
                <span className="text-[var(--text)]">× {search.rooms}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--text-secondary)]">Nights</span>
                <span className="text-[var(--text)]">× {availability.nights}</span>
              </div>

              {/* Dynamic Extra Charges */}
              {(Number(form.extra_beds) > 0 || Number(form.children_with_bed) > 0 || Number(form.children_no_bed) > 0 || Number(form.infants) > 0) && (
                <div className="border-t border-dashed border-[var(--border)] pt-2 space-y-1 text-xs text-[var(--text-secondary)]">
                  {Number(form.extra_beds) > 0 && (
                    <div className="flex justify-between">
                      <span>Extra Beds ({form.extra_beds} × {search.rooms} rms × {availability.nights} nts)</span>
                      <span>+{platform.formatCurrency((Number(form.extra_beds) || 0) * (Number(room_type.extra_bed_charge ?? selected.extra_bed_charge ?? 0)) * search.rooms * availability.nights)}</span>
                    </div>
                  )}
                  {Number(form.children_with_bed) > 0 && (
                    <div className="flex justify-between">
                      <span>Child w/ Bed ({form.children_with_bed} × {search.rooms} rms × {availability.nights} nts)</span>
                      <span>+{platform.formatCurrency((Number(form.children_with_bed) || 0) * (Number(room_type.child_with_bed_rate ?? selected.child_with_bed_rate ?? 0)) * search.rooms * availability.nights)}</span>
                    </div>
                  )}
                  {Number(form.children_no_bed) > 0 && (
                    <div className="flex justify-between">
                      <span>Child no Bed ({form.children_no_bed} × {search.rooms} rms × {availability.nights} nts)</span>
                      <span>+{platform.formatCurrency((Number(form.children_no_bed) || 0) * (Number(room_type.child_no_bed_rate ?? selected.child_no_bed_rate ?? 0)) * search.rooms * availability.nights)}</span>
                    </div>
                  )}
                  {Number(form.infants) > 0 && (
                    <div className="flex justify-between">
                      <span>Infants ({form.infants} × {search.rooms} rms × {availability.nights} nts)</span>
                      <span>+{platform.formatCurrency((Number(form.infants) || 0) * (Number(room_type.infant_rate ?? selected.infant_rate ?? 0)) * search.rooms * availability.nights)}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Per-night breakdown */}
              {availability.price_per_night?.length > 0 && (
                <details className="text-xs">
                  <summary className="text-[var(--primary)] cursor-pointer font-medium">View nightly rates</summary>
                  <div className="mt-2 space-y-1 pl-2 border-l-2 border-[var(--border)]">
                    {availability.price_per_night.map(pn => (
                      <div key={pn.date} className="flex justify-between text-[var(--text-secondary)]">
                        <span>{platform.formatDateShort(pn.date)}</span>
                        <span>{platform.formatCurrency(pn.price)}</span>
                      </div>
                    ))}
                  </div>
                </details>
              )}
            </div>

            <div className="border-t border-[var(--border)] pt-3">
              <div className="flex justify-between">
                <span className="text-base font-semibold text-[var(--text)]">Estimated Total</span>
                <span className="text-xl font-bold text-[var(--text)]">
                  {platform.formatCurrency(
                    Number(availability.total_price || 0) +
                    (((Number(form.extra_beds) || 0) * Number(room_type.extra_bed_charge ?? selected.extra_bed_charge ?? 0) +
                      (Number(form.children_with_bed) || 0) * Number(room_type.child_with_bed_rate ?? selected.child_with_bed_rate ?? 0) +
                      (Number(form.children_no_bed) || 0) * Number(room_type.child_no_bed_rate ?? selected.child_no_bed_rate ?? 0) +
                      (Number(form.infants) || 0) * Number(room_type.infant_rate ?? selected.infant_rate ?? 0)) *
                      search.rooms * availability.nights)
                  )}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                Final total confirmed upon booking hold
              </p>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-100 rounded-lg p-4 text-xs text-blue-700 leading-relaxed">
            <p className="font-semibold mb-1">How booking works</p>
            <p>
              1. You create a <strong>held</strong> booking (inventory is locked).<br />
              2. <strong>Confirm</strong> it within the hold window.<br />
              3. Hotel reviews and <strong>confirms</strong> the booking.<br />
              4. Guest checks in. Done!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
