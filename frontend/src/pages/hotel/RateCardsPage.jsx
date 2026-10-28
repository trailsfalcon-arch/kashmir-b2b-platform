import { useState, useEffect } from 'react';
import { getMyHotel } from '../../api/hotels';
import { getRoomTypes } from '../../api/roomTypes';
import { getRatesForRoomType, bulkCreateRates, updateRateCard, deleteRateCard } from '../../api/rateCards';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Select from '../../components/Select';
import LoadingSpinner from '../../components/LoadingSpinner';
import { CreditCard, Check, MapPin, Globe, Copy, ArrowRight, Calendar, Info } from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/PageHeader';

const MEAL_PLANS = ['EP', 'CP', 'MAP', 'AP'];
const MP_LABELS = { EP: 'Room Only', CP: 'Bed & Breakfast', MAP: 'Half Board', AP: 'Full Board' };

const RATE_TYPES = [
  {
    key: 'local',
    label: 'Local DMC',
    icon: MapPin,
    color: '#3a8563',
    bg: '#edf7f2',
    desc: 'Rates for agents based in your state — they bring you consistent volume',
  },
  {
    key: 'outbound',
    label: 'Outbound',
    icon: Globe,
    color: '#466897',
    bg: '#e2eaf4',
    desc: 'Rates for agents from other states — standard B2B pricing',
  },
];

function buildEmptyRates() {
  return MEAL_PLANS.map(mp => ({
    meal_plan: mp,
    single_rate: '', double_rate: '', triple_rate: '',
    extra_bed_charge: 0, child_with_bed_rate: 0, child_no_bed_rate: 0, infant_rate: 0,
    single_available: true, double_available: true, triple_available: true, quad_available: false,
    valid_from: '', valid_to: '',
    _isNew: true,
  }));
}

// Format date for display
function formatDate(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

// Check if a rate card is currently valid
function getRateValidity(rate) {
  if (!rate.valid_from && !rate.valid_to) return { status: 'open', label: 'Always valid' };
  const today = new Date().toISOString().split('T')[0];
  if (rate.valid_to && rate.valid_to < today) return { status: 'expired', label: `Expired ${formatDate(rate.valid_to)}` };
  if (rate.valid_from && rate.valid_from > today) return { status: 'future', label: `Starts ${formatDate(rate.valid_from)}` };
  if (rate.valid_from || rate.valid_to) {
    const parts = [];
    if (rate.valid_from) parts.push(`From ${formatDate(rate.valid_from)}`);
    if (rate.valid_to) parts.push(`Until ${formatDate(rate.valid_to)}`);
    return { status: 'active', label: parts.join(' · ') };
  }
  return { status: 'open', label: 'Always valid' };
}

const VALIDITY_COLORS = {
  open:    { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  active:  { bg: '#f1f5fa', color: '#2563eb', border: '#bfdbfe' },
  future:  { bg: '#fefce8', color: '#ca8a04', border: '#fef08a' },
  expired: { bg: '#fef2f2', color: '#dc2626', border: '#fecaca' },
};

export default function RateCardsPage() {
  const [hotel, setHotel] = useState(null);
  const [roomTypes, setRoomTypes] = useState([]);
  const [selectedRT, setSelectedRT] = useState(null);
  const [activeRateType, setActiveRateType] = useState('local');
  const [rates, setRates] = useState(buildEmptyRates());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copying, setCopying] = useState(false);

  useEffect(() => { loadHotel(); }, []);

  const loadHotel = async () => {
    try {
      const h = await getMyHotel();
      setHotel(h.data);
      const rt = await getRoomTypes(h.data.id);
      setRoomTypes(rt.data);
      if (rt.data.length > 0) {
        setSelectedRT(rt.data[0]);
        await loadRates(rt.data[0].id, 'local');
      }
    } catch (err) {
      toast.error('Failed to load');
    } finally {
      setLoading(false);
    }
  };

  const loadRates = async (roomTypeId, rateType) => {
    try {
      const res = await getRatesForRoomType(roomTypeId, rateType);
      const existing = res.data;
      const rateMap = {};
      existing.forEach(r => { rateMap[r.meal_plan] = r; });
      const fullRates = MEAL_PLANS.map(mp => rateMap[mp] || {
        meal_plan: mp,
        single_rate: '', double_rate: '', triple_rate: '',
        extra_bed_charge: 0, child_with_bed_rate: 0, child_no_bed_rate: 0, infant_rate: 0,
        single_available: true, double_available: true, triple_available: true, quad_available: false,
        valid_from: '', valid_to: '',
        _isNew: true,
      });
      setRates(fullRates);
    } catch (err) {
      setRates(buildEmptyRates());
    }
  };

  const handleRTChange = async (rtId) => {
    const rt = roomTypes.find(r => r.id === rtId);
    setSelectedRT(rt);
    setLoading(true);
    await loadRates(rtId, activeRateType);
    setLoading(false);
  };

  const handleRateTypeChange = async (rateType) => {
    setActiveRateType(rateType);
    if (selectedRT) {
      setLoading(true);
      await loadRates(selectedRT.id, rateType);
      setLoading(false);
    }
  };

  const updateRate = (idx, field, value) => {
    const updated = [...rates];
    updated[idx] = { ...updated[idx], [field]: value };
    setRates(updated);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Validate date ranges
      for (const r of rates) {
        if (r.valid_from && r.valid_to && r.valid_from > r.valid_to) {
          toast.error(`${r.meal_plan}: "Valid From" must be before "Valid To"`);
          setSaving(false);
          return;
        }
      }

      const toCreate = rates
        .filter(r => r.single_rate && r.double_rate)
        .map(r => ({
          room_type_id: selectedRT.id,
          meal_plan: r.meal_plan,
          rate_type: activeRateType,
          valid_from: r.valid_from || null,
          valid_to: r.valid_to || null,
          single_rate: Number(r.single_rate),
          double_rate: Number(r.double_rate),
          triple_rate: r.triple_rate ? Number(r.triple_rate) : undefined,
          extra_bed_charge: Number(r.extra_bed_charge) || 0,
          child_with_bed_rate: Number(r.child_with_bed_rate) || 0,
          child_no_bed_rate: Number(r.child_no_bed_rate) || 0,
          infant_rate: Number(r.infant_rate) || 0,
          single_available: true,
          double_available: true,
          triple_available: !!r.triple_rate,
          quad_available: false,
        }));

      if (toCreate.length === 0) {
        toast.error('Fill at least single and double rates');
        return;
      }

      await bulkCreateRates({ rates: toCreate });
      const tierLabel = activeRateType === 'local' ? 'Local DMC' : 'Outbound';
      toast.success(`${toCreate.length} ${tierLabel} rate cards saved!`);
      await loadRates(selectedRT.id, activeRateType);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyToOutbound = async () => {
    if (activeRateType !== 'local') {
      toast.error('Switch to Local DMC tab first to copy rates');
      return;
    }

    const filledRates = rates.filter(r => r.single_rate && r.double_rate);
    if (filledRates.length === 0) {
      toast.error('Save local rates first before copying');
      return;
    }

    const markupStr = prompt('Enter markup percentage for outbound rates (e.g. 15 for 15% higher):', '15');
    if (markupStr === null) return;

    const markup = Number(markupStr);
    if (isNaN(markup) || markup < 0) {
      toast.error('Invalid markup percentage');
      return;
    }

    const multiplier = 1 + (markup / 100);
    setCopying(true);

    try {
      const outboundRates = filledRates.map(r => ({
        room_type_id: selectedRT.id,
        meal_plan: r.meal_plan,
        rate_type: 'outbound',
        valid_from: r.valid_from || null,
        valid_to: r.valid_to || null,
        single_rate: Math.round(Number(r.single_rate) * multiplier),
        double_rate: Math.round(Number(r.double_rate) * multiplier),
        triple_rate: r.triple_rate ? Math.round(Number(r.triple_rate) * multiplier) : undefined,
        extra_bed_charge: Number(r.extra_bed_charge) || 0,
        child_with_bed_rate: Number(r.child_with_bed_rate) || 0,
        child_no_bed_rate: Number(r.child_no_bed_rate) || 0,
        infant_rate: Number(r.infant_rate) || 0,
        single_available: true,
        double_available: true,
        triple_available: !!r.triple_rate,
        quad_available: false,
      }));

      await bulkCreateRates({ rates: outboundRates });
      toast.success(`Outbound rates created with ${markup}% markup!`);
      setActiveRateType('outbound');
      await loadRates(selectedRT.id, 'outbound');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to copy rates');
    } finally {
      setCopying(false);
    }
  };

  if (loading && !selectedRT) return <LoadingSpinner size="lg" />;

  const activeConfig = RATE_TYPES.find(rt => rt.key === activeRateType);

  return (
    <div>
      <PageHeader
        className="mb-6"
        eyebrow="Pricing"
        title="Rate Cards"
        description="Set prices for each meal plan and occupancy type"
      />

      {roomTypes.length === 0 ? (
        <Card><p className="text-[var(--text-secondary)]">Create room types first before setting rates.</p></Card>
      ) : (
        <>
          {/* Room Type Selector */}
          <div className="mb-6">
            <Select
              label="Select Room Type"
              value={selectedRT?.id || ''}
              onChange={(e) => handleRTChange(e.target.value)}
            >
              {roomTypes.map(rt => (
                <option key={rt.id} value={rt.id}>
                  {rt.name} — Base ₹{Number(rt.base_price).toLocaleString()}
                </option>
              ))}
            </Select>
          </div>

          {/* Rate Type Tabs */}
          <div className="flex items-center gap-3 mb-2">
            {RATE_TYPES.map((rt) => {
              const isActive = activeRateType === rt.key;
              const Icon = rt.icon;
              return (
                <button
                  key={rt.key}
                  onClick={() => handleRateTypeChange(rt.key)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all border"
                  style={{
                    background: isActive ? rt.bg : '#fff',
                    borderColor: isActive ? rt.color : '#e8e1d5',
                    color: isActive ? rt.color : '#6e675f',
                  }}
                >
                  <Icon size={16} />
                  {rt.label}
                  {isActive && <span className="ml-1 text-xs opacity-70">●</span>}
                </button>
              );
            })}
            {activeRateType === 'local' && (
              <button
                onClick={handleCopyToOutbound}
                disabled={copying}
                className="ml-auto flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all border border-[#e8e1d5] text-[#6e675f] hover:bg-[#fcfbf8]"
              >
                <Copy size={14} />
                {copying ? 'Copying...' : 'Copy to Outbound with markup'}
                <ArrowRight size={14} />
              </button>
            )}
          </div>

          {/* Rate type description */}
          <div className="mb-6 px-1">
            <p className="text-xs text-[var(--text-secondary)]">{activeConfig?.desc}</p>
          </div>

          {/* Validity info banner */}
          <div className="mb-5 flex items-start gap-2 px-4 py-3 rounded-xl bg-blue-50 border border-blue-100">
            <Info size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-blue-700">
              <strong>Valid From / Valid To</strong> — Optional. Leave blank for rates that apply indefinitely.
              Set dates for seasonal pricing — e.g. peak summer rates valid April–June, winter rates valid November–February.
              Agents will only see rates that are valid on their check-in date.
            </p>
          </div>

          {/* Rate Cards Grid */}
          {loading ? (
            <div className="flex justify-center py-12"><LoadingSpinner /></div>
          ) : (
            <>
              <div className="space-y-4 mb-6">
                {rates.map((rate, idx) => {
                  const validity = getRateValidity(rate);
                  const validityStyle = VALIDITY_COLORS[validity.status];
                  return (
                    <div key={rate.meal_plan} className="card card-static overflow-hidden">

                      {/* Card Header */}
                      <div className="flex items-center gap-3 px-5 py-4 border-b border-[var(--border)]">
                        <div
                          className="h-8 w-8 rounded-lg flex items-center justify-center flex-shrink-0"
                          style={{ background: activeConfig.bg }}
                        >
                          <CreditCard size={16} style={{ color: activeConfig.color }} />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-sm">{rate.meal_plan}</h3>
                          <p className="text-xs text-[var(--text-secondary)]">{MP_LABELS[rate.meal_plan]}</p>
                        </div>
                        {/* Validity badge */}
                        <span
                          className="text-[11px] font-semibold px-2.5 py-1 rounded-full border"
                          style={{
                            background: validityStyle.bg,
                            color: validityStyle.color,
                            borderColor: validityStyle.border,
                          }}
                        >
                          {validity.label}
                        </span>
                        {!rate._isNew && (
                          <>
                            <Check size={15} className="text-green-500 flex-shrink-0" />
                            {rate.id && (
                              <button
                                type="button"
                                className="text-xs text-[var(--danger)]"
                                onClick={async () => {
                                  if (!confirm('Delete this rate card?')) return;
                                  try {
                                    await deleteRateCard(rate.id);
                                    toast.success('Deleted');
                                    loadRates(selectedRT.id, activeRateType);
                                  } catch (err) {
                                    toast.error(err.response?.data?.message || 'Delete failed');
                                  }
                                }}
                              >
                                Delete
                              </button>
                            )}
                          </>
                        )}
                      </div>

                      <div className="p-5 space-y-4">
                        {/* Validity date row */}
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <Calendar size={13} className="text-[var(--text-secondary)]" />
                            <span className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wide">
                              Validity Period
                            </span>
                            <span className="text-[11px] text-[var(--text-muted)]">
                              — leave blank for open-ended rates
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                                Valid From
                              </label>
                              <input
                                type="date"
                                value={rate.valid_from || ''}
                                onChange={(e) => updateRate(idx, 'valid_from', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-white"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                                Valid To
                              </label>
                              <input
                                type="date"
                                value={rate.valid_to || ''}
                                min={rate.valid_from || ''}
                                onChange={(e) => updateRate(idx, 'valid_to', e.target.value)}
                                className="w-full px-3 py-2 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-white"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Rate fields */}
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-wide">
                              Rates & Charges
                            </span>
                          </div>
                          <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
                            <Input
                              label="Single ₹"
                              type="number"
                              placeholder="3500"
                              value={rate.single_rate}
                              onChange={(e) => updateRate(idx, 'single_rate', e.target.value)}
                            />
                            <Input
                              label="Double ₹"
                              type="number"
                              placeholder="4500"
                              value={rate.double_rate}
                              onChange={(e) => updateRate(idx, 'double_rate', e.target.value)}
                            />
                            <Input
                              label="Triple ₹"
                              type="number"
                              placeholder="5500"
                              value={rate.triple_rate || ''}
                              onChange={(e) => updateRate(idx, 'triple_rate', e.target.value)}
                            />
                            <Input
                              label="Extra Bed ₹"
                              type="number"
                              placeholder="1200"
                              value={rate.extra_bed_charge}
                              onChange={(e) => updateRate(idx, 'extra_bed_charge', e.target.value)}
                            />
                            <Input
                              label="Child+Bed ₹"
                              type="number"
                              placeholder="800"
                              value={rate.child_with_bed_rate}
                              onChange={(e) => updateRate(idx, 'child_with_bed_rate', e.target.value)}
                            />
                            <Input
                              label="Child NoBed ₹"
                              type="number"
                              placeholder="400"
                              value={rate.child_no_bed_rate}
                              onChange={(e) => updateRate(idx, 'child_no_bed_rate', e.target.value)}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <Button onClick={handleSave} loading={saving} size="lg" className="w-full">
                Save {activeConfig.label} Rate Cards
              </Button>
            </>
          )}
        </>
      )}
    </div>
  );
}
