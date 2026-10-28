import { useState, useEffect } from 'react';
import { getMyRatePlans, createRatePlan, deleteRatePlan, updateRatePlan } from '../../api/ratePlans';
import { getMyHotel, updateHotel } from '../../api/hotels';
import { getRoomTypes } from '../../api/roomTypes';
import { getVerifiedAgents } from '../../api/users';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Select from '../../components/Select';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';
import {
  Users, Plus, Trash2, Star, Search, X, Pencil,
  CheckCircle2, MapPin, Building2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/PageHeader';

const AGENT_TYPE_LABELS = {
  local: 'Local DMC',
  outbound: 'Outbound',
};

export default function RatePlansPage() {
  const [plans, setPlans] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [hotel, setHotel] = useState(null);
  const [allAgents, setAllAgents] = useState([]);
  const [preferredAgents, setPreferredAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingPreferred, setSavingPreferred] = useState(false);
  const [agentSearch, setAgentSearch] = useState('');
  const [activeTab, setActiveTab] = useState('preferred'); // 'preferred' | 'plans'
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    agent_id: '', room_type_id: '', rate_type: 'discount_percent',
    discount_percent: '', flat_rate: '', valid_from: '', valid_to: '', notes: '',
  });

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [plansRes, hotelRes, agentsRes] = await Promise.all([
        getMyRatePlans(),
        getMyHotel(),
        getVerifiedAgents(),
      ]);
      setPlans(plansRes.data);
      setHotel(hotelRes.data);
      setAllAgents(agentsRes.data);
      setPreferredAgents(hotelRes.data.preferred_agents || []);
      const rtRes = await getRoomTypes(hotelRes.data.id);
      setRoomTypes(rtRes.data);
    } catch (err) {
      toast.error('Failed to load');
    } finally {
      setLoading(false);
    }
  };

  // ── Preferred agents helpers ──
  const isPreferred = (agentId) => preferredAgents.includes(agentId);

  const togglePreferred = (agentId) => {
    setPreferredAgents(prev =>
      prev.includes(agentId)
        ? prev.filter(id => id !== agentId)
        : [...prev, agentId],
    );
  };

  const savePreferredAgents = async () => {
    setSavingPreferred(true);
    try {
      await updateHotel(hotel.id, { preferred_agents: preferredAgents });
      toast.success('Preferred agents saved!');
      loadData();
    } catch (err) {
      toast.error('Failed to save');
    } finally {
      setSavingPreferred(false);
    }
  };

  const filteredAgents = allAgents.filter(a => {
    if (!agentSearch) return true;
    const q = agentSearch.toLowerCase();
    return (
      a.name?.toLowerCase().includes(q) ||
      a.company_name?.toLowerCase().includes(q) ||
      a.city?.toLowerCase().includes(q)
    );
  });

  // ── Rate plan helpers ──
  const resetForm = () => {
    setEditingId(null);
    setForm({
      agent_id: '', room_type_id: '', rate_type: 'discount_percent',
      discount_percent: '', flat_rate: '', valid_from: '', valid_to: '', notes: '',
    });
  };

  const openEdit = (p) => {
    setEditingId(p.id);
    setForm({
      agent_id: p.agent_id,
      room_type_id: p.room_type_id || '',
      rate_type: p.rate_type,
      discount_percent: p.discount_percent ?? '',
      flat_rate: p.flat_rate ?? '',
      valid_from: p.valid_from || '',
      valid_to: p.valid_to || '',
      notes: p.notes || '',
    });
    setShowModal(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        rate_type: form.rate_type,
        discount_percent: form.rate_type === 'discount_percent' ? Number(form.discount_percent) : undefined,
        flat_rate: form.rate_type === 'flat_rate' ? Number(form.flat_rate) : undefined,
        valid_from: form.valid_from || undefined,
        valid_to: form.valid_to || undefined,
        notes: form.notes || undefined,
      };
      if (editingId) {
        await updateRatePlan(editingId, payload);
        toast.success('Rate plan updated');
      } else {
        await createRatePlan({
          ...payload,
          agent_id: form.agent_id,
          room_type_id: form.room_type_id || undefined,
        });
        toast.success('Rate plan created!');
      }
      setShowModal(false);
      resetForm();
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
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

  const preferredAgentObjects = allAgents.filter(a => preferredAgents.includes(a.id));

  return (
    <div>
      <PageHeader
        className="mb-6"
        eyebrow="Agent relationships"
        title="Agent Rate Plans"
        description="Manage preferred agents and private pricing"
        actions={<>
        {activeTab === 'plans' && (
          <Button onClick={() => setShowModal(true)}><Plus size={16} className="mr-1.5" /> New Rate Plan</Button>
        )}
        </>}
      />

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-[var(--border)]">
        {[
          { id: 'preferred', label: 'Preferred Agents', count: preferredAgents.length },
          { id: 'plans', label: 'Special Rate Plans', count: plans.length },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              activeTab === tab.id
                ? 'border-[var(--primary)] text-[var(--primary)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text)]'
            }`}
          >
            {tab.label}
            {tab.count > 0 && (
              <span className={`ml-2 text-[11px] px-1.5 py-0.5 rounded-full ${
                activeTab === tab.id
                  ? 'bg-[var(--primary)]/10 text-[var(--primary)]'
                  : 'bg-gray-100 text-gray-500'
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* ── Preferred Agents Tab ── */}
      {activeTab === 'preferred' && (
        <div className="space-y-5">
          {/* Info banner */}
          <div className="flex items-start gap-3 px-4 py-3 rounded-xl bg-amber-50 border border-amber-100">
            <Star size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900">What preferred agents get</p>
              <p className="text-xs text-amber-700 mt-0.5">
                Preferred agents appear first in your booking queue, can be given exclusive rate plans,
                and you can build a trusted long-term B2B relationship with them on the platform.
              </p>
            </div>
          </div>

          {/* Currently preferred */}
          {preferredAgentObjects.length > 0 && (
            <div className="card card-static overflow-hidden">
              <div className="px-5 py-4 border-b border-[var(--border)]">
                <h3 className="text-sm font-semibold text-[var(--text)]">
                  Your Preferred Agents ({preferredAgentObjects.length})
                </h3>
              </div>
              <div className="divide-y divide-[var(--border)]">
                {preferredAgentObjects.map(agent => (
                  <div key={agent.id} className="flex items-center justify-between px-5 py-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-9 rounded-full bg-[var(--primary)]/10 flex items-center justify-center flex-shrink-0 text-sm font-bold text-[var(--primary)]">
                        {agent.name?.[0]?.toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--text)] truncate">{agent.name}</p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {agent.company_name && <span>{agent.company_name} · </span>}
                          {agent.city}
                          {agent.agent_type && (
                            <span className="ml-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                              {AGENT_TYPE_LABELS[agent.agent_type] || agent.agent_type}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => togglePreferred(agent.id)}
                      className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors flex-shrink-0"
                    >
                      <X size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Search & add agents */}
          <div className="card card-static overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--border)]">
              <h3 className="text-sm font-semibold text-[var(--text)] mb-3">
                Add Agents from Platform ({allAgents.length} verified agents)
              </h3>
              <div className="relative">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  type="text"
                  placeholder="Search by name, company or city..."
                  value={agentSearch}
                  onChange={e => setAgentSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
              </div>
            </div>

            {allAgents.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <Users size={32} className="mx-auto text-[var(--border)] mb-3" />
                <p className="text-sm text-[var(--text-secondary)]">No verified agents on the platform yet</p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)] max-h-[400px] overflow-y-auto">
                {filteredAgents.map(agent => {
                  const preferred = isPreferred(agent.id);
                  const hasRatePlan = plans.some(p => p.agent_id === agent.id);
                  return (
                    <div
                      key={agent.id}
                      className={`flex items-center justify-between px-5 py-3 transition-colors ${
                        preferred ? 'bg-emerald-50/50' : 'hover:bg-[var(--surface-alt)]/50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold ${
                          preferred ? 'bg-emerald-100 text-emerald-700' : 'bg-[var(--surface-alt)] text-[var(--text-secondary)]'
                        }`}>
                          {agent.name?.[0]?.toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-[var(--text)] truncate">{agent.name}</p>
                            {preferred && <CheckCircle2 size={13} className="text-emerald-600 flex-shrink-0" />}
                          </div>
                          <p className="text-xs text-[var(--text-secondary)] truncate">
                            {agent.company_name && <span>{agent.company_name} · </span>}
                            {agent.city}
                            {agent.agent_type && (
                              <span className={`ml-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                                agent.agent_type === 'local'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-purple-50 text-purple-700'
                              }`}>
                                {AGENT_TYPE_LABELS[agent.agent_type] || agent.agent_type}
                              </span>
                            )}
                            {hasRatePlan && (
                              <span className="ml-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-700">
                                Has rate plan
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => togglePreferred(agent.id)}
                        className={`ml-3 flex-shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                          preferred
                            ? 'bg-emerald-100 text-emerald-700 hover:bg-red-50 hover:text-red-600'
                            : 'bg-[var(--primary)]/5 text-[var(--primary)] hover:bg-[var(--primary)]/10'
                        }`}
                      >
                        {preferred ? 'Remove' : '+ Prefer'}
                      </button>
                    </div>
                  );
                })}
                {filteredAgents.length === 0 && (
                  <div className="px-5 py-8 text-center text-sm text-[var(--text-secondary)]">
                    No agents match "{agentSearch}"
                  </div>
                )}
              </div>
            )}
          </div>

          <Button
            onClick={savePreferredAgents}
            loading={savingPreferred}
            className="w-full"
          >
            <CheckCircle2 size={16} className="mr-1.5" />
            Save Preferred Agents ({preferredAgents.length} selected)
          </Button>
        </div>
      )}

      {/* ── Special Rate Plans Tab ── */}
      {activeTab === 'plans' && (
        <>
          {plans.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No rate plans yet"
              description="Create private pricing for your preferred or regular agents."
              action={<Button onClick={() => setShowModal(true)}>Create Rate Plan</Button>}
            />
          ) : (
            <div className="space-y-3">
              {plans.map((p) => {
                const agent = allAgents.find(a => a.id === p.agent_id);
                return (
                  <div key={p.id} className="card p-5 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="font-semibold text-sm text-[var(--text)]">
                          {agent?.name || p.agent?.name || 'Agent'}
                        </p>
                        {agent && isPreferred(agent.id) && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-700 flex items-center gap-0.5">
                            <Star size={9} /> Preferred
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {agent?.company_name && <span>{agent.company_name} · </span>}
                        {p.room_type?.name || 'All room types'} ·
                        {p.rate_type === 'discount_percent'
                          ? ` ${p.discount_percent}% off`
                          : ` ₹${Number(p.flat_rate).toLocaleString()} flat`}
                        {p.valid_from ? ` · ${p.valid_from} to ${p.valid_to}` : ''}
                      </p>
                      {p.notes && <p className="text-xs text-[var(--text-secondary)] mt-1 italic">{p.notes}</p>}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEdit(p)}
                        className="p-2 text-[var(--text-secondary)] hover:text-[var(--primary)] hover:bg-[var(--surface-alt)] rounded-lg transition-colors"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(p.id)}
                        className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ── Create Rate Plan Modal ── */}
      <Modal isOpen={showModal} onClose={() => { setShowModal(false); resetForm(); }} title={editingId ? 'Edit Rate Plan' : 'Create Rate Plan'} size="md">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Select Agent</label>
            <select
              value={form.agent_id}
              onChange={e => setForm({ ...form, agent_id: e.target.value })}
              required
              disabled={!!editingId}
              className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-white"
            >
              <option value="">Choose an agent...</option>
              {allAgents.map(a => (
                <option key={a.id} value={a.id}>
                  {a.name}{a.company_name ? ` — ${a.company_name}` : ''}{a.city ? ` (${a.city})` : ''}
                  {isPreferred(a.id) ? '  (Preferred)' : ''}
                </option>
              ))}
            </select>
          </div>
          <Select label="Room Type (optional)" value={form.room_type_id} onChange={e => setForm({ ...form, room_type_id: e.target.value })}>
            <option value="">All room types</option>
            {roomTypes.map(rt => <option key={rt.id} value={rt.id}>{rt.name}</option>)}
          </Select>
          <Select label="Rate Type" value={form.rate_type} onChange={e => setForm({ ...form, rate_type: e.target.value })}>
            <option value="discount_percent">Percentage Discount</option>
            <option value="flat_rate">Flat Rate per Night</option>
          </Select>
          {form.rate_type === 'discount_percent' ? (
            <Input label="Discount %" type="number" placeholder="25" value={form.discount_percent}
              onChange={e => setForm({ ...form, discount_percent: e.target.value })} required />
          ) : (
            <Input label="Flat Rate ₹" type="number" placeholder="4000" value={form.flat_rate}
              onChange={e => setForm({ ...form, flat_rate: e.target.value })} required />
          )}
          <div className="grid grid-cols-2 gap-3">
            <Input label="Valid From" type="date" value={form.valid_from}
              onChange={e => setForm({ ...form, valid_from: e.target.value })} />
            <Input label="Valid To" type="date" value={form.valid_to}
              onChange={e => setForm({ ...form, valid_to: e.target.value })} />
          </div>
          <Input label="Notes" placeholder="e.g. Regular agent, 50+ bookings/year" value={form.notes}
            onChange={e => setForm({ ...form, notes: e.target.value })} />
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => { setShowModal(false); resetForm(); }} className="flex-1">Cancel</Button>
            <Button type="submit" loading={saving} className="flex-1">{editingId ? 'Save changes' : 'Create Rate Plan'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
