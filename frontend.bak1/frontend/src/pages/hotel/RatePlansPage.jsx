import { useState, useEffect } from 'react';
import { getMyRatePlans, createRatePlan, deleteRatePlan } from '../../api/ratePlans';
import { getMyHotel } from '../../api/hotels';
import { getRoomTypes } from '../../api/roomTypes';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Select from '../../components/Select';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Users, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function RatePlansPage() {
  const [plans, setPlans] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    agent_id: '', room_type_id: '', rate_type: 'discount_percent',
    discount_percent: '', flat_rate: '', valid_from: '', valid_to: '', notes: '',
  });

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [plansRes, hotelRes] = await Promise.all([getMyRatePlans(), getMyHotel()]);
      setPlans(plansRes.data);
      const rtRes = await getRoomTypes(hotelRes.data.id);
      setRoomTypes(rtRes.data);
    } catch (err) {
      toast.error('Failed to load');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createRatePlan({
        agent_id: form.agent_id,
        room_type_id: form.room_type_id || undefined,
        rate_type: form.rate_type,
        discount_percent: form.rate_type === 'discount_percent' ? Number(form.discount_percent) : undefined,
        flat_rate: form.rate_type === 'flat_rate' ? Number(form.flat_rate) : undefined,
        valid_from: form.valid_from || undefined,
        valid_to: form.valid_to || undefined,
        notes: form.notes || undefined,
      });
      toast.success('Rate plan created!');
      setShowModal(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this rate plan?')) return;
    try {
      await deleteRatePlan(id);
      toast.success('Deleted');
      loadData();
    } catch (err) { toast.error('Failed to delete'); }
  };

  if (loading) return <LoadingSpinner size="lg" />;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Agent Rate Plans</h1>
          <p className="text-sm text-[var(--text-secondary)]">Set private pricing for specific agents</p>
        </div>
        <Button onClick={() => setShowModal(true)}><Plus size={16} className="mr-1.5" /> New Rate Plan</Button>
      </div>

      {plans.length === 0 ? (
        <EmptyState icon={Users} title="No rate plans yet" description="Create private pricing for your regular agents." action={<Button onClick={() => setShowModal(true)}>Create Rate Plan</Button>} />
      ) : (
        <div className="space-y-3">
          {plans.map((p) => (
            <div key={p.id} className="bg-white rounded-xl border border-[var(--border)] p-5 flex items-center justify-between">
              <div>
                <p className="font-semibold text-sm">{p.agent?.name || p.agent_id}</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {p.room_type?.name || 'All room types'} •
                  {p.rate_type === 'discount_percent' ? ` ${p.discount_percent}% off` : ` ₹${Number(p.flat_rate).toLocaleString()} flat`}
                  {p.valid_from ? ` • ${p.valid_from} to ${p.valid_to}` : ''}
                </p>
                {p.notes && <p className="text-xs text-[var(--text-secondary)] mt-1 italic">{p.notes}</p>}
              </div>
              <button onClick={() => handleDelete(p.id)} className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Create Rate Plan" size="md">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Agent User ID" placeholder="Paste the agent's user ID" value={form.agent_id} onChange={(e) => setForm({...form, agent_id: e.target.value})} required />
          <Select label="Room Type (optional)" value={form.room_type_id} onChange={(e) => setForm({...form, room_type_id: e.target.value})}>
            <option value="">All room types</option>
            {roomTypes.map(rt => <option key={rt.id} value={rt.id}>{rt.name}</option>)}
          </Select>
          <Select label="Rate Type" value={form.rate_type} onChange={(e) => setForm({...form, rate_type: e.target.value})}>
            <option value="discount_percent">Percentage Discount</option>
            <option value="flat_rate">Flat Rate per Night</option>
          </Select>
          {form.rate_type === 'discount_percent' ? (
            <Input label="Discount %" type="number" placeholder="25" value={form.discount_percent} onChange={(e) => setForm({...form, discount_percent: e.target.value})} required />
          ) : (
            <Input label="Flat Rate ₹" type="number" placeholder="4000" value={form.flat_rate} onChange={(e) => setForm({...form, flat_rate: e.target.value})} required />
          )}
          <div className="grid grid-cols-2 gap-3">
            <Input label="Valid From" type="date" value={form.valid_from} onChange={(e) => setForm({...form, valid_from: e.target.value})} />
            <Input label="Valid To" type="date" value={form.valid_to} onChange={(e) => setForm({...form, valid_to: e.target.value})} />
          </div>
          <Input label="Notes" placeholder="Regular agent, 50+ bookings/year" value={form.notes} onChange={(e) => setForm({...form, notes: e.target.value})} />
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setShowModal(false)} className="flex-1">Cancel</Button>
            <Button type="submit" loading={saving} className="flex-1">Create</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
