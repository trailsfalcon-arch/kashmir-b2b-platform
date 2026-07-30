import { useState, useEffect } from 'react';
import { getMyHotel } from '../../api/hotels';
import { getRoomTypes } from '../../api/roomTypes';
import { getRatesForRoomType, bulkCreateRates, updateRateCard } from '../../api/rateCards';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Select from '../../components/Select';
import LoadingSpinner from '../../components/LoadingSpinner';
import { CreditCard, Check } from 'lucide-react';
import toast from 'react-hot-toast';

const MEAL_PLANS = ['EP', 'CP', 'MAP', 'AP'];
const MP_LABELS = { EP: 'Room Only', CP: 'Bed & Breakfast', MAP: 'Half Board', AP: 'Full Board' };

export default function RateCardsPage() {
  const [hotel, setHotel] = useState(null);
  const [roomTypes, setRoomTypes] = useState([]);
  const [selectedRT, setSelectedRT] = useState(null);
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadHotel(); }, []);

  const loadHotel = async () => {
    try {
      const h = await getMyHotel();
      setHotel(h.data);
      const rt = await getRoomTypes(h.data.id);
      setRoomTypes(rt.data);
      if (rt.data.length > 0) {
        setSelectedRT(rt.data[0]);
        await loadRates(rt.data[0].id);
      }
    } catch (err) {
      toast.error('Failed to load');
    } finally {
      setLoading(false);
    }
  };

  const loadRates = async (roomTypeId) => {
    try {
      const res = await getRatesForRoomType(roomTypeId);
      const existing = res.data;
      // Build full 4-plan array with defaults for missing plans
      const rateMap = {};
      existing.forEach(r => { rateMap[r.meal_plan] = r; });
      const fullRates = MEAL_PLANS.map(mp => rateMap[mp] || {
        meal_plan: mp, single_rate: '', double_rate: '', triple_rate: '',
        extra_bed_charge: 0, child_with_bed_rate: 0, child_no_bed_rate: 0, infant_rate: 0,
        single_available: true, double_available: true, triple_available: true, quad_available: false,
        _isNew: true,
      });
      setRates(fullRates);
    } catch (err) {
      setRates(MEAL_PLANS.map(mp => ({
        meal_plan: mp, single_rate: '', double_rate: '', triple_rate: '',
        extra_bed_charge: 0, child_with_bed_rate: 0, child_no_bed_rate: 0, infant_rate: 0,
        single_available: true, double_available: true, triple_available: true, quad_available: false,
        _isNew: true,
      })));
    }
  };

  const handleRTChange = async (rtId) => {
    const rt = roomTypes.find(r => r.id === rtId);
    setSelectedRT(rt);
    setLoading(true);
    await loadRates(rtId);
    setLoading(false);
  };

  const updateRate = (idx, field, value) => {
    const updated = [...rates];
    updated[idx] = { ...updated[idx], [field]: value };
    setRates(updated);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const toCreate = rates.filter(r => r.single_rate && r.double_rate).map(r => ({
        room_type_id: selectedRT.id,
        meal_plan: r.meal_plan,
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
      toast.success(`${toCreate.length} rate cards saved!`);
      await loadRates(selectedRT.id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner size="lg" />;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Rate Cards</h1>
          <p className="text-sm text-[var(--text-secondary)]">Set prices for each meal plan and occupancy type</p>
        </div>
      </div>

      {roomTypes.length === 0 ? (
        <Card><p className="text-[var(--text-secondary)]">Create room types first before setting rates.</p></Card>
      ) : (
        <>
          {/* Room Type Selector */}
          <div className="mb-6">
            <Select label="Select Room Type" value={selectedRT?.id || ''} onChange={(e) => handleRTChange(e.target.value)}>
              {roomTypes.map(rt => <option key={rt.id} value={rt.id}>{rt.name} — Base ₹{Number(rt.base_price).toLocaleString()}</option>)}
            </Select>
          </div>

          {/* Rate Cards Grid */}
          <div className="space-y-4 mb-6">
            {rates.map((rate, idx) => (
              <div key={rate.meal_plan} className="bg-white rounded-xl border border-[var(--border)] p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-8 w-8 bg-[var(--primary)]/10 rounded-lg flex items-center justify-center">
                    <CreditCard size={16} className="text-[var(--primary)]" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm">{rate.meal_plan}</h3>
                    <p className="text-xs text-[var(--text-secondary)]">{MP_LABELS[rate.meal_plan]}</p>
                  </div>
                  {!rate._isNew && <Check size={16} className="ml-auto text-green-500" />}
                </div>
                <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
                  <Input label="Single ₹" type="number" placeholder="3500" value={rate.single_rate} onChange={(e) => updateRate(idx, 'single_rate', e.target.value)} />
                  <Input label="Double ₹" type="number" placeholder="4500" value={rate.double_rate} onChange={(e) => updateRate(idx, 'double_rate', e.target.value)} />
                  <Input label="Triple ₹" type="number" placeholder="5500" value={rate.triple_rate || ''} onChange={(e) => updateRate(idx, 'triple_rate', e.target.value)} />
                  <Input label="Extra Bed ₹" type="number" placeholder="1200" value={rate.extra_bed_charge} onChange={(e) => updateRate(idx, 'extra_bed_charge', e.target.value)} />
                  <Input label="Child+Bed ₹" type="number" placeholder="800" value={rate.child_with_bed_rate} onChange={(e) => updateRate(idx, 'child_with_bed_rate', e.target.value)} />
                  <Input label="Child NoBed ₹" type="number" placeholder="400" value={rate.child_no_bed_rate} onChange={(e) => updateRate(idx, 'child_no_bed_rate', e.target.value)} />
                </div>
              </div>
            ))}
          </div>

          <Button onClick={handleSave} loading={saving} size="lg" className="w-full">
            Save All Rate Cards
          </Button>
        </>
      )}
    </div>
  );
}
