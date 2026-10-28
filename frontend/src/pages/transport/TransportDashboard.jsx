import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Car, ClipboardText, ArrowRight, Lightning, MapPin, Plus } from '@phosphor-icons/react';
import toast from 'react-hot-toast';
import { incomingTransportBookings, myVehicles, setVehicleAvailability } from '../../api/transport';
import platform from '../../config/platform';
import { AVAILABILITY, TRANSPORT_HUBS, vehicleLabel, vehicleIcon, tripLabel } from '../../config/transport';
import PageHeader from '../../components/PageHeader';
import StatusBadge from '../../components/StatusBadge';
import Segmented from '../../components/Segmented';
import EmptyState from '../../components/EmptyState';
import { SkeletonStatRow } from '../../components/Skeleton';
import { GlassCard, CountUp, Reveal } from '../../components/common/Fx';

export default function TransportDashboard() {
  const [jobs, setJobs] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);

  const load = async () => {
    try {
      const [j, v] = await Promise.all([incomingTransportBookings(), myVehicles()]);
      setJobs(j.data || []);
      setVehicles(v.data || []);
    } catch {
      toast.error('Failed to load fleet');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  // Optimistic: the toggle should feel instant, it is a one-tap daily action.
  const updateStatus = async (vehicle, patch) => {
    const before = vehicles;
    setVehicles((vs) => vs.map((v) => (v.id === vehicle.id ? { ...v, ...patch } : v)));
    setSavingId(vehicle.id);
    try {
      await setVehicleAvailability(vehicle.id, {
        availability: patch.availability ?? vehicle.availability,
        current_base: patch.current_base ?? vehicle.current_base ?? undefined,
      });
    } catch (err) {
      setVehicles(before);
      toast.error(err.response?.data?.message || 'Could not update status');
    } finally {
      setSavingId(null);
    }
  };

  const free = vehicles.filter((v) => v.availability === 'available').length;
  const waiting = jobs.filter((j) => j.status === 'requested');
  const upcoming = jobs.filter((j) => j.status === 'accepted');

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Fleet control"
        title="Today"
        description="Set each vehicle's status once in the morning. Agents searching your routes see who is free right now."
        actions={
          <Link to="/transport/vehicles" className="btn-ghost"><Plus size={15} weight="bold" /> Add vehicle</Link>
        }
      />

      {loading ? <SkeletonStatRow /> : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <GlassCard dark className="zaal-grain card-3d p-5 flex flex-col justify-between" style={{ minHeight: 150, background: 'linear-gradient(150deg,#071526 0%,#0a1d37 52%,#16365c 100%)' }}>
            <div className="morph-blob absolute pointer-events-none" style={{ right: -30, top: -34, width: 116, height: 116, background: 'radial-gradient(circle, rgba(200,150,62,0.34) 0%, transparent 70%)' }} />
            <p className="relative z-[2] text-[10px] font-bold uppercase tracking-[0.14em] text-white/50">Free right now</p>
            <p className="relative z-[2] font-display text-iridescent tabular" style={{ fontSize: '3.2rem', fontWeight: 800, lineHeight: 1 }}>
              <CountUp value={free} />
            </p>
            <p className="relative z-[2] text-[11.5px] text-white/50">of {vehicles.length} in your fleet</p>
          </GlassCard>
          {[
            { label: 'Vehicles', value: vehicles.length, sub: 'registered', icon: Car },
            { label: 'Waiting on you', value: waiting.length, sub: 'requests to answer', icon: Lightning, tone: waiting.length ? 'var(--warning)' : undefined },
            { label: 'Accepted', value: upcoming.length, sub: 'upcoming jobs', icon: ClipboardText, tone: 'var(--success)' },
          ].map((s) => (
            <GlassCard key={s.label} surface="card" className="stat-card p-5 flex flex-col justify-between" style={{ minHeight: 150 }}>
              <div className="flex items-center justify-between">
                <p className="section-label">{s.label}</p>
                <s.icon size={17} className="text-[var(--text-muted)]" />
              </div>
              <p className="font-display tabular" style={{ fontSize: '2.4rem', fontWeight: 800, lineHeight: 1, color: s.tone || 'var(--text)' }}>
                <CountUp value={s.value} />
              </p>
              <p className="text-[12px] text-[var(--text-muted)]">{s.sub}</p>
            </GlassCard>
          ))}
        </div>
      )}

      {/* ── Daily status board ── */}
      <section className="card card-static overflow-hidden">
        <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border)' }}>
          <div>
            <h2 className="font-display text-[18px] font-bold tracking-tight">Daily status</h2>
            <p className="text-[12.5px] text-[var(--text-secondary)]">One tap per vehicle. Changes save instantly.</p>
          </div>
        </div>
        {!loading && vehicles.length === 0 ? (
          <EmptyState icon={Car} title="No vehicles yet"
            description="Add your first vehicle and its driver, then publish route rates so agents can find you."
            action={<Link to="/transport/vehicles" className="btn-primary sheen"><Plus size={15} weight="bold" /> Add vehicle</Link>} />
        ) : (
          <div className="p-5 grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {vehicles.map((v, idx) => {
              const VIcon = vehicleIcon(v.vehicle_type);
              const isFree = v.availability === 'available';
              return (
                <Reveal key={v.id} delay={Math.min(idx, 6) * 50}>
                  <div
                    className="rounded-2xl p-4 transition-all duration-300"
                    style={{
                      border: `1px solid ${isFree ? 'rgba(45,106,79,0.28)' : 'var(--border)'}`,
                      background: isFree ? 'linear-gradient(160deg,#fff,var(--success-bg))' : '#fff',
                      boxShadow: isFree ? '0 10px 26px -14px rgba(45,106,79,0.45)' : 'var(--shadow-sm)',
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <span className="h-11 w-11 rounded-xl grid place-items-center flex-shrink-0 zaal-gradient-navy">
                        <VIcon size={21} weight="light" style={{ color: 'var(--accent-light)' }} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold truncate">{v.make_model}</p>
                        <p className="text-[12px] text-[var(--text-secondary)]">
                          <span className="ref-code">{v.registration_number}</span> · {vehicleLabel(v.vehicle_type)} · {v.seats} seats
                        </p>
                        <p className="text-[12px] text-[var(--text-muted)] mt-0.5">{v.driver_name}</p>
                      </div>
                      <StatusBadge status={v.availability} />
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <Segmented
                        size="sm"
                        ariaLabel={`Status for ${v.registration_number}`}
                        value={v.availability}
                        disabled={savingId === v.id}
                        onChange={(val) => updateStatus(v, { availability: val })}
                        options={AVAILABILITY}
                      />
                      <div className="relative flex-1 min-w-[120px]">
                        <MapPin size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                        <select
                          className="input-base !py-1.5 !pl-7 !text-[12px] !rounded-[10px]"
                          value={v.current_base || ''}
                          onChange={(e) => updateStatus(v, { current_base: e.target.value })}
                          aria-label="Current base"
                        >
                          <option value="">Base town</option>
                          {TRANSPORT_HUBS.map((h) => <option key={h} value={h}>{h}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        )}
      </section>

      {/* ── Waiting requests ── */}
      {waiting.length > 0 && (
        <section className="card card-static overflow-hidden">
          <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border)' }}>
            <h2 className="font-display text-[18px] font-bold tracking-tight">Waiting on you</h2>
            <Link to="/transport/jobs" className="text-[13px] font-semibold text-[var(--accent-text)] flex items-center gap-1 hover:gap-2 transition-all">
              Answer requests <ArrowRight size={13} />
            </Link>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {waiting.slice(0, 5).map((j) => (
              <div key={j.id} className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[var(--surface)] transition-colors">
                <div className="min-w-0">
                  <p className="font-semibold truncate">{j.from_location}{j.to_location ? ` to ${j.to_location}` : ''}</p>
                  <p className="text-[12px] text-[var(--text-secondary)]">
                    <span className="ref-code">{j.booking_ref}</span> · {platform.formatDate(j.travel_date)} · {tripLabel(j.trip_type)} · {j.passengers} pax
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="font-display text-[18px] font-bold tabular">{platform.formatCurrency(j.agent_rate)}</p>
                  <StatusBadge status={j.status} />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
