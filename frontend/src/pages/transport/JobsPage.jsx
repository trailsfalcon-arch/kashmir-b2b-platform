import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ClipboardText, ArrowRight, Users, CalendarBlank, Clock, MapPin, CheckCircle, XCircle, Phone, Car,
} from '@phosphor-icons/react';
import toast from 'react-hot-toast';
import {
  incomingTransportBookings, acceptTransport, declineTransport, completeTransport, myVehicles,
} from '../../api/transport';
import platform from '../../config/platform';
import { vehicleLabel, vehicleIcon, tripLabel } from '../../config/transport';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import Segmented from '../../components/Segmented';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { SkeletonList } from '../../components/Skeleton';

export default function JobsPage() {
  const [jobs, setJobs] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('requested');
  const [accepting, setAccepting] = useState(null);
  const [vehicleId, setVehicleId] = useState('');
  const [payout, setPayout] = useState('');
  const [declining, setDeclining] = useState(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const [j, v] = await Promise.all([incomingTransportBookings(), myVehicles()]);
      setJobs(j.data || []);
      setVehicles(v.data || []);
    } catch {
      toast.error('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  // Only vehicles the backend will accept: same class, enough seats. Free ones first.
  const eligible = useMemo(() => {
    if (!accepting) return [];
    return vehicles
      .filter((v) => v.is_active !== false && v.vehicle_type === accepting.vehicle_type && v.seats >= accepting.passengers)
      .sort((a, b) => (b.availability === 'available') - (a.availability === 'available'));
  }, [accepting, vehicles]);

  const openAccept = (job) => {
    setAccepting(job);
    setPayout('');
    const first = vehicles.find((v) => v.vehicle_type === job.vehicle_type && v.seats >= job.passengers && v.availability === 'available')
      || vehicles.find((v) => v.vehicle_type === job.vehicle_type && v.seats >= job.passengers);
    setVehicleId(first?.id || '');
  };

  const confirmAccept = async () => {
    if (!vehicleId) { toast.error('Choose a vehicle'); return; }
    setBusy(true);
    try {
      await acceptTransport(accepting.id, { vehicle_id: vehicleId, ...(payout ? { driver_payout: Number(payout) } : {}) });
      toast.success(`${accepting.booking_ref} accepted`);
      setAccepting(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Accept failed');
    } finally {
      setBusy(false);
    }
  };

  const confirmDecline = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await declineTransport(declining.id, { reason });
      toast.success('Request declined');
      setDeclining(null);
      setReason('');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not decline');
    } finally {
      setBusy(false);
    }
  };

  const complete = async (job) => {
    try { await completeTransport(job.id); toast.success('Marked complete'); load(); }
    catch (err) { toast.error(err.response?.data?.message || 'Could not complete'); }
  };

  const counts = useMemo(() => ({
    requested: jobs.filter((j) => j.status === 'requested').length,
    accepted: jobs.filter((j) => j.status === 'accepted').length,
    completed: jobs.filter((j) => j.status === 'completed').length,
  }), [jobs]);
  const visible = tab === 'all' ? jobs : jobs.filter((j) => j.status === tab);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Work"
        title="Jobs"
        description="Requests from agents at your published rates. Accept with a specific vehicle, or decline with a reason the agent will see."
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          ariaLabel="Filter jobs"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'requested', label: `Waiting ${counts.requested}` },
            { value: 'accepted', label: `Accepted ${counts.accepted}` },
            { value: 'completed', label: `Done ${counts.completed}` },
            { value: 'all', label: 'All' },
          ]}
        />
      </div>

      {loading ? <SkeletonList rows={4} /> : visible.length === 0 ? (
        <div className="card card-static">
          <EmptyState icon={ClipboardText} title={tab === 'requested' ? 'Nothing waiting' : 'No jobs here'}
            description="New requests appear here the moment an agent books one of your rates." />
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {visible.map((j, idx) => {
              const VIcon = vehicleIcon(j.vehicle_type);
              return (
                <motion.div key={j.id} layout
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0, transition: { delay: Math.min(idx, 8) * 0.04 } }}
                            exit={{ opacity: 0, x: -20 }}
                            className="card overflow-hidden">
                  <div className="flex flex-col md:flex-row">
                    <div className="md:w-1.5 h-1.5 md:h-auto flex-shrink-0" style={{
                      background: j.status === 'requested' ? 'linear-gradient(180deg,var(--accent),var(--accent-light))'
                        : j.status === 'accepted' ? 'var(--success)' : 'var(--border-strong)',
                    }} />
                    <div className="flex-1 p-5 flex flex-col lg:flex-row lg:items-center gap-4">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <span className="h-11 w-11 rounded-xl grid place-items-center flex-shrink-0 zaal-gradient-navy">
                          <VIcon size={20} weight="light" style={{ color: 'var(--accent-light)' }} />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-semibold flex items-center gap-1.5">
                              {j.from_location}{j.to_location && <><ArrowRight size={13} className="text-[var(--accent)]" />{j.to_location}</>}
                            </p>
                            <StatusBadge status={j.status} />
                          </div>
                          <p className="text-[12px] text-[var(--text-secondary)] mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                            <span className="ref-code">{j.booking_ref}</span>
                            <span className="flex items-center gap-1"><CalendarBlank size={12} /> {platform.formatDate(j.travel_date)}</span>
                            {j.pickup_time && <span className="flex items-center gap-1"><Clock size={12} /> {j.pickup_time.slice(0, 5)}</span>}
                            <span>{tripLabel(j.trip_type)}</span>
                            <span>{vehicleLabel(j.vehicle_type)}</span>
                            <span className="flex items-center gap-1"><Users size={12} /> {j.passengers}</span>
                          </p>
                          <p className="text-[12.5px] mt-1.5">
                            <span className="font-medium">{j.lead_passenger_name}</span>
                            {j.agent?.company_name && <span className="text-[var(--text-muted)]"> via {j.agent.company_name}</span>}
                            {j.pickup_address && <span className="text-[var(--text-muted)] inline-flex items-center gap-1 ml-2"><MapPin size={11} /> {j.pickup_address}</span>}
                          </p>
                          {j.vehicle && (
                            <p className="text-[12px] text-[var(--success)] mt-1 flex items-center gap-1.5">
                              <Car size={12} /> {j.vehicle.make_model} · <span className="ref-code">{j.vehicle.registration_number}</span> · {j.vehicle.driver_name}
                            </p>
                          )}
                          {j.special_requests && <p className="text-[12px] text-[var(--text-secondary)] mt-1 italic">"{j.special_requests}"</p>}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 lg:flex-col lg:items-end">
                        <div className="lg:text-right">
                          <p className="font-display text-[22px] font-bold tabular">{platform.formatCurrency(j.agent_rate)}</p>
                          {j.driver_payout != null && (
                            <p className="text-[11px] text-[var(--text-muted)]">
                              driver {platform.formatCurrency(j.driver_payout)} · you keep {platform.formatCurrency(Number(j.agent_rate) - Number(j.driver_payout))}
                            </p>
                          )}
                        </div>
                        <div className="flex gap-1.5">
                          {j.status === 'requested' && (
                            <>
                              <Button size="sm" onClick={() => openAccept(j)}><CheckCircle size={14} weight="fill" /> Accept</Button>
                              <Button size="sm" variant="ghost" onClick={() => { setDeclining(j); setReason(''); }}>Decline</Button>
                            </>
                          )}
                          {j.status === 'accepted' && (
                            <>
                              {j.agent?.phone && <a href={`tel:${j.agent.phone}`} className="btn-ghost !py-1.5 !px-3 !text-[12.5px]"><Phone size={13} /> Agent</a>}
                              <Button size="sm" variant="accent" onClick={() => complete(j)}>Mark complete</Button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      {/* ── Accept: choose the vehicle ── */}
      <Modal isOpen={!!accepting} onClose={() => setAccepting(null)} title="Assign a vehicle" size="md">
        {accepting && (
          <div className="space-y-5">
            <p className="text-[13px] text-[var(--text-secondary)]">
              {accepting.booking_ref} needs a <strong className="text-[var(--text)]">{vehicleLabel(accepting.vehicle_type)}</strong> for{' '}
              <strong className="text-[var(--text)]">{accepting.passengers}</strong> on {platform.formatDate(accepting.travel_date)}.
              Only vehicles that fit are listed.
            </p>
            {eligible.length === 0 ? (
              <div className="rounded-2xl p-4 text-[13px] flex items-start gap-2" style={{ background: 'var(--warning-bg)', color: 'var(--warning)' }}>
                <XCircle size={16} weight="fill" className="flex-shrink-0 mt-0.5" />
                No {vehicleLabel(accepting.vehicle_type)} in your fleet seats {accepting.passengers}. Add one on the Vehicles page or decline this request.
              </div>
            ) : (
              <div className="space-y-2" role="radiogroup" aria-label="Vehicle">
                {eligible.map((v) => {
                  const VIcon = vehicleIcon(v.vehicle_type);
                  const chosen = v.id === vehicleId;
                  return (
                    <button key={v.id} type="button" role="radio" aria-checked={chosen} onClick={() => setVehicleId(v.id)}
                            className="w-full text-left rounded-2xl p-3.5 flex items-center gap-3 transition-all duration-200"
                            style={{
                              border: `1.5px solid ${chosen ? 'var(--accent)' : 'var(--border)'}`,
                              background: chosen ? 'var(--accent-muted)' : '#fff',
                              boxShadow: chosen ? 'var(--ring-focus)' : 'none',
                            }}>
                      <span className="h-10 w-10 rounded-xl grid place-items-center zaal-gradient-navy flex-shrink-0">
                        <VIcon size={18} weight="light" style={{ color: 'var(--accent-light)' }} />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block font-semibold">{v.make_model} <span className="ref-code text-[12px] text-[var(--text-secondary)]">{v.registration_number}</span></span>
                        <span className="block text-[12px] text-[var(--text-secondary)]">{v.seats} seats · {v.driver_name}{v.current_base ? ` · in ${v.current_base}` : ''}</span>
                      </span>
                      <StatusBadge status={v.availability} />
                    </button>
                  );
                })}
              </div>
            )}
            <Input label="Driver payout (private)" type="number" min="0" value={payout} onChange={(e) => setPayout(e.target.value)}
                   hint="Only you see this. It records what you pay the driver, so your margin is tracked." />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setAccepting(null)}>Cancel</Button>
              <Button onClick={confirmAccept} loading={busy} disabled={eligible.length === 0}>Accept job</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* ── Decline with a reason ── */}
      <Modal isOpen={!!declining} onClose={() => setDeclining(null)} title="Decline request" size="sm">
        {declining && (
          <form onSubmit={confirmDecline} className="space-y-4">
            <p className="text-[13px] text-[var(--text-secondary)]">The agent sees this, so a clear reason helps them rebook quickly.</p>
            <div className="flex flex-wrap gap-2">
              {['No vehicle free that day', 'Route not operating', 'Rate has changed'].map((r) => (
                <button key={r} type="button" onClick={() => setReason(r)}
                        className="badge badge-primary cursor-pointer !py-1.5 !px-3" style={reason === r ? { background: 'var(--primary)', color: '#fff' } : undefined}>
                  {r}
                </button>
              ))}
            </div>
            <textarea className="input-base min-h-[80px]" value={reason} onChange={(e) => setReason(e.target.value)} required placeholder="Reason" />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDeclining(null)}>Keep it</Button>
              <Button type="submit" variant="danger" loading={busy}>Decline</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
