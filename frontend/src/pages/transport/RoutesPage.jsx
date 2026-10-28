import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Plus, Trash, ArrowRight, Path, Clock, CurrencyInr, CheckCircle, MapPin } from '@phosphor-icons/react';
import toast from 'react-hot-toast';
import { createRoute, myRoutes, removeRoute, updateRoute } from '../../api/transport';
import platform from '../../config/platform';
import { VEHICLE_TYPES, TRIP_TYPES, TRANSPORT_HUBS, vehicleLabel, vehicleIcon, tripLabel, tripIcon } from '../../config/transport';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Select from '../../components/Select';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import { SkeletonList } from '../../components/Skeleton';

const EMPTY = {
  from_location: 'Srinagar', to_location: 'Gulmarg', trip_type: 'round_trip', vehicle_type: 'suv',
  rate: '', included_km: '', estimated_hours: '', extra_km_rate: '',
  driver_allowance_included: true, tolls_and_permits_included: false, notes: '',
};

export default function RoutesPage() {
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const load = () => myRoutes()
    .then((r) => setRoutes(r.data || []))
    .catch(() => toast.error('Failed to load routes'))
    .finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, rate: Number(form.rate) };
      ['included_km', 'estimated_hours', 'extra_km_rate'].forEach((k) => {
        if (payload[k] === '') delete payload[k]; else payload[k] = Number(payload[k]);
      });
      if (!payload.notes) delete payload.notes;
      if (payload.trip_type === 'full_day_local' || !payload.to_location) delete payload.to_location;
      await createRoute(payload);
      toast.success('Rate published');
      setOpen(false);
      setForm(EMPTY);
      load();
    } catch (err) {
      const msg = err.response?.data?.message;
      toast.error(Array.isArray(msg) ? msg[0] : msg || 'Could not save rate');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (r) => {
    setRoutes((rs) => rs.map((x) => (x.id === r.id ? { ...x, is_active: !x.is_active } : x)));
    try { await updateRoute(r.id, { is_active: !r.is_active }); }
    catch { toast.error('Could not update'); load(); }
  };

  const remove = async (r) => {
    if (!window.confirm('Remove this rate? Agents will no longer see it.')) return;
    try { await removeRoute(r.id); toast.success('Rate removed'); load(); }
    catch (err) { toast.error(err.response?.data?.message || 'Could not remove'); }
  };

  // Group by origin so a long rate list reads like a tariff sheet.
  const grouped = useMemo(() => {
    const g = {};
    routes.forEach((r) => { (g[r.from_location] ||= []).push(r); });
    return Object.entries(g).sort(([a], [b]) => a.localeCompare(b));
  }, [routes]);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Tariff"
        title="Route rates"
        description="Publish what you want to be paid per vehicle for each route. Agents book at this price, so there is no back-and-forth."
        actions={<Button onClick={() => setOpen(true)}><Plus size={15} weight="bold" /> Publish a rate</Button>}
      />

      {loading ? <SkeletonList rows={4} /> : routes.length === 0 ? (
        <div className="card card-static">
          <EmptyState icon={Path} title="No rates published"
            description="Start with your most common runs, such as Srinagar to Gulmarg round trip or airport transfers."
            action={<Button onClick={() => setOpen(true)}><Plus size={15} weight="bold" /> Publish a rate</Button>} />
        </div>
      ) : grouped.map(([from, list]) => (
        <section key={from} className="card card-static overflow-hidden">
          <div className="px-6 py-3.5 flex items-center gap-2" style={{ borderBottom: '1px solid var(--border)', background: 'linear-gradient(180deg,#fff,var(--surface))' }}>
            <MapPin size={15} weight="fill" className="text-[var(--accent)]" />
            <h2 className="font-display text-[17px] font-bold tracking-tight">From {from}</h2>
            <span className="badge badge-accent ml-1">{list.length}</span>
          </div>
          <div className="divide-y divide-[var(--border)]">
            <AnimatePresence initial={false}>
              {list.map((r) => {
                const VIcon = vehicleIcon(r.vehicle_type);
                const TIcon = tripIcon(r.trip_type);
                return (
                  <motion.div key={r.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                              className={`group px-6 py-4 flex flex-wrap items-center gap-4 transition-colors hover:bg-[var(--surface)] ${r.is_active ? '' : 'opacity-55'}`}>
                    <span className="h-11 w-11 rounded-xl grid place-items-center flex-shrink-0 zaal-gradient-navy transition-transform duration-300 group-hover:scale-105">
                      <VIcon size={20} weight="light" style={{ color: 'var(--accent-light)' }} />
                    </span>
                    <div className="min-w-[200px] flex-1">
                      <p className="font-semibold flex items-center gap-2">
                        {r.from_location}
                        {r.to_location && <><ArrowRight size={13} className="text-[var(--accent)]" /> {r.to_location}</>}
                      </p>
                      <p className="text-[12px] text-[var(--text-secondary)] flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
                        <span className="flex items-center gap-1"><TIcon size={12} /> {tripLabel(r.trip_type)}</span>
                        <span>{vehicleLabel(r.vehicle_type)}</span>
                        {r.included_km && <span className="flex items-center gap-1"><Path size={12} /> {r.included_km} km</span>}
                        {r.estimated_hours && <span className="flex items-center gap-1"><Clock size={12} /> {r.estimated_hours} h</span>}
                        {r.extra_km_rate && <span className="flex items-center gap-1"><CurrencyInr size={12} /> {r.extra_km_rate}/km extra</span>}
                        {r.driver_allowance_included && <span className="flex items-center gap-1 text-[var(--success)]"><CheckCircle size={12} weight="fill" /> Driver allowance</span>}
                      </p>
                    </div>
                    <p className="font-display text-[22px] font-bold tabular">{platform.formatCurrency(r.rate)}</p>
                    <div className="flex items-center gap-1.5">
                      <Button size="sm" variant="secondary" onClick={() => toggleActive(r)}>{r.is_active ? 'Pause' : 'Resume'}</Button>
                      <button type="button" onClick={() => remove(r)} aria-label="Remove rate"
                              className="h-8 w-8 rounded-lg grid place-items-center text-[var(--text-muted)] transition-colors hover:bg-[var(--danger-bg)] hover:text-[var(--danger)]">
                        <Trash size={15} />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </section>
      ))}

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Publish a route rate" size="lg">
        <form onSubmit={submit} className="space-y-5">
          <datalist id="zaal-route-hubs">{TRANSPORT_HUBS.map((h) => <option key={h} value={h} />)}</datalist>
          <div className="grid sm:grid-cols-2 gap-4">
            <Input label="From" list="zaal-route-hubs" icon={MapPin} value={form.from_location} onChange={set('from_location')} required />
            <Input label="To" list="zaal-route-hubs" icon={MapPin} value={form.to_location} onChange={set('to_location')}
                   disabled={form.trip_type === 'full_day_local'} hint={form.trip_type === 'full_day_local' ? 'Not needed for a local full day' : undefined} />
            <Select label="Trip type" value={form.trip_type} onChange={set('trip_type')}>
              {TRIP_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </Select>
            <Select label="Vehicle class" value={form.vehicle_type} onChange={set('vehicle_type')}>
              {VEHICLE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Input label="Rate (INR)" type="number" min="1" value={form.rate} onChange={set('rate')} required className="col-span-2 sm:col-span-1" />
            <Input label="Km included" type="number" min="0" value={form.included_km} onChange={set('included_km')} />
            <Input label="Hours" type="number" min="0" value={form.estimated_hours} onChange={set('estimated_hours')} />
            <Input label="Extra per km" type="number" min="0" value={form.extra_km_rate} onChange={set('extra_km_rate')} />
          </div>
          <div className="flex flex-wrap gap-5 text-[13px] font-medium">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.driver_allowance_included} onChange={set('driver_allowance_included')} className="h-4 w-4 accent-[var(--primary)]" />
              Driver allowance included
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.tolls_and_permits_included} onChange={set('tolls_and_permits_included')} className="h-4 w-4 accent-[var(--primary)]" />
              Tolls and permits included
            </label>
          </div>
          <div>
            <label className="field-label">Notes for agents</label>
            <textarea className="input-base min-h-[76px]" value={form.notes} onChange={set('notes')}
                      placeholder="Parking, waiting time, sightseeing stops" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Publish rate</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
