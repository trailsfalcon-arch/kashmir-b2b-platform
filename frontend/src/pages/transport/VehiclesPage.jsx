import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Plus, Trash, Car, Snowflake, Seat, IdentificationCard, Phone } from '@phosphor-icons/react';
import toast from 'react-hot-toast';
import { createVehicle, myVehicles, setVehicleAvailability, removeVehicle } from '../../api/transport';
import { VEHICLE_TYPES, AVAILABILITY, vehicleLabel, vehicleIcon } from '../../config/transport';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Select from '../../components/Select';
import Modal from '../../components/Modal';
import Segmented from '../../components/Segmented';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { SkeletonList } from '../../components/Skeleton';

const EMPTY = {
  vehicle_type: 'suv', make_model: '', registration_number: '', seats: 6, has_ac: true, year: '',
  driver_name: '', driver_phone: '', driver_licence_number: '',
};

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const load = () => myVehicles()
    .then((r) => setVehicles(r.data || []))
    .catch(() => toast.error('Failed to load fleet'))
    .finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, seats: Number(form.seats), registration_number: form.registration_number.toUpperCase().replace(/\s/g, '') };
      if (!payload.year) delete payload.year; else payload.year = Number(payload.year);
      if (!payload.driver_licence_number) delete payload.driver_licence_number;
      await createVehicle(payload);
      toast.success('Vehicle added');
      setOpen(false);
      setForm(EMPTY);
      load();
    } catch (err) {
      const msg = err.response?.data?.message;
      toast.error(Array.isArray(msg) ? msg[0] : msg || 'Could not add vehicle');
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (v, availability) => {
    setVehicles((vs) => vs.map((x) => (x.id === v.id ? { ...x, availability } : x)));
    try { await setVehicleAvailability(v.id, { availability }); }
    catch (err) { toast.error(err.response?.data?.message || 'Could not update'); load(); }
  };

  const remove = async (v) => {
    if (!window.confirm(`Remove ${v.make_model} (${v.registration_number}) from your fleet?`)) return;
    try { await removeVehicle(v.id); toast.success('Vehicle removed'); load(); }
    catch (err) { toast.error(err.response?.data?.message || 'Cannot remove'); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Fleet"
        title="Vehicles"
        description="Every vehicle you run, with the driver assigned to it. Agents only see vehicle class and seats, never driver details."
        actions={<Button onClick={() => setOpen(true)}><Plus size={15} weight="bold" /> Add vehicle</Button>}
      />

      {loading ? <SkeletonList rows={3} /> : vehicles.length === 0 ? (
        <div className="card card-static">
          <EmptyState icon={Car} title="Your fleet is empty" description="Add a vehicle to start receiving requests from agents."
            action={<Button onClick={() => setOpen(true)}><Plus size={15} weight="bold" /> Add vehicle</Button>} />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          <AnimatePresence initial={false}>
            {vehicles.map((v, idx) => {
              const VIcon = vehicleIcon(v.vehicle_type);
              return (
                <motion.div
                  key={v.id}
                  layout
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0, transition: { delay: Math.min(idx, 8) * 0.04 } }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="card group overflow-hidden"
                >
                  <div className="relative h-28 zaal-gradient-navy overflow-hidden">
                    <div className="absolute inset-0 zaal-mesh opacity-70" />
                    <div className="morph-blob absolute" style={{ width: 140, height: 140, right: -36, top: -44, background: 'radial-gradient(circle, rgba(200,150,62,0.38), transparent 68%)' }} />
                    <VIcon size={54} weight="light" className="absolute left-5 bottom-3 transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-3" style={{ color: 'var(--accent-light)' }} />
                    <div className="absolute right-3 top-3"><StatusBadge status={v.availability} /></div>
                    <p className="absolute right-4 bottom-3 ref-code text-[13px] text-white/85 tracking-wider">{v.registration_number}</p>
                  </div>
                  <div className="p-4">
                    <p className="font-display text-[17px] font-bold tracking-tight">{v.make_model}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-[12px] text-[var(--text-secondary)]">
                      <span>{vehicleLabel(v.vehicle_type)}</span>
                      <span className="flex items-center gap-1"><Seat size={12} /> {v.seats} seats</span>
                      {v.has_ac && <span className="flex items-center gap-1"><Snowflake size={12} /> AC</span>}
                      {v.year && <span>{v.year}</span>}
                    </div>
                    <div className="mt-3 rounded-xl px-3 py-2.5 flex items-center justify-between text-[12.5px]"
                         style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
                      <span className="flex items-center gap-1.5 font-medium"><IdentificationCard size={14} className="text-[var(--text-muted)]" /> {v.driver_name}</span>
                      <a href={`tel:${v.driver_phone}`} className="flex items-center gap-1 text-[var(--accent-text)] font-semibold"><Phone size={12} /> {v.driver_phone}</a>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <Segmented size="sm" ariaLabel="Availability" value={v.availability} onChange={(a) => setStatus(v, a)} options={AVAILABILITY} />
                      <button type="button" onClick={() => remove(v)} aria-label="Remove vehicle"
                              className="h-8 w-8 rounded-lg grid place-items-center text-[var(--text-muted)] transition-colors hover:bg-[var(--danger-bg)] hover:text-[var(--danger)]">
                        <Trash size={15} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Add a vehicle" size="lg">
        <form onSubmit={submit} className="space-y-6">
          <fieldset>
            <legend className="section-label mb-3">Vehicle</legend>
            <div className="grid sm:grid-cols-2 gap-4">
              <Select label="Class" value={form.vehicle_type} onChange={set('vehicle_type')}>
                {VEHICLE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label} ({t.seats} seats)</option>)}
              </Select>
              <Input label="Make and model" value={form.make_model} onChange={set('make_model')} required placeholder="Toyota Innova Crysta" />
              <Input label="Registration" value={form.registration_number} onChange={set('registration_number')} required placeholder="JK01AB1234" />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Seats" type="number" min="1" max="60" value={form.seats} onChange={set('seats')} required />
                <Input label="Year" type="number" min="1990" max="2100" value={form.year} onChange={set('year')} placeholder="2022" />
              </div>
            </div>
            <label className="mt-3 inline-flex items-center gap-2 text-[13px] font-medium cursor-pointer">
              <input type="checkbox" checked={form.has_ac} onChange={set('has_ac')} className="h-4 w-4 accent-[var(--primary)]" />
              Air conditioned
            </label>
          </fieldset>
          <fieldset>
            <legend className="section-label mb-3">Driver</legend>
            <div className="grid sm:grid-cols-3 gap-4">
              <Input label="Name" value={form.driver_name} onChange={set('driver_name')} required />
              <Input label="Mobile" value={form.driver_phone} onChange={set('driver_phone')} required placeholder="98XXXXXXXX" />
              <Input label="Licence no." value={form.driver_licence_number} onChange={set('driver_licence_number')} placeholder="Optional" />
            </div>
          </fieldset>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}><Plus size={15} weight="bold" /> Add vehicle</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
