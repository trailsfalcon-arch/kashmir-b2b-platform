import { useEffect, useState } from 'react';
import {
  MagnifyingGlass, ArrowRight, SealCheck, Users, Clock, Path, CurrencyInr,
  CheckCircle, MapPin, Car, PaperPlaneTilt, CalendarBlank,
} from '@phosphor-icons/react';
import toast from 'react-hot-toast';
import { searchTransport, requestTransport, myTransportBookings } from '../../api/transport';
import platform from '../../config/platform';
import {
  TRIP_TYPES, VEHICLE_TYPES, TRANSPORT_HUBS, vehicleLabel, vehicleIcon, tripLabel,
} from '../../config/transport';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Select from '../../components/Select';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { SkeletonCards } from '../../components/Skeleton';
import { GlassCard, Reveal } from '../../components/common/Fx';

const tomorrow = () => new Date(Date.now() + 86400000).toISOString().split('T')[0];

export default function TransportSearchPage() {
  const [query, setQuery] = useState({
    from_location: 'Srinagar', to_location: 'Gulmarg', travel_date: tomorrow(),
    trip_type: 'round_trip', vehicle_type: '', passengers: 2,
  });
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState(null);
  const [guest, setGuest] = useState({ lead_passenger_name: '', lead_passenger_phone: '', pickup_time: '09:00', pickup_address: '', special_requests: '' });
  const [sending, setSending] = useState(false);
  const [requests, setRequests] = useState([]);

  const set = (k) => (e) => setQuery({ ...query, [k]: e.target.value });

  const loadRequests = () =>
    myTransportBookings().then((r) => setRequests(r.data || [])).catch(() => {});
  useEffect(() => { loadRequests(); }, []);

  const search = async (e) => {
    e?.preventDefault();
    setSearching(true);
    try {
      const params = { ...query, passengers: Number(query.passengers) || 1 };
      if (!params.vehicle_type) delete params.vehicle_type;
      if (!params.to_location || params.trip_type === 'full_day_local') delete params.to_location;
      const res = await searchTransport(params);
      setResults(res.data.results || []);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Search failed');
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const send = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await requestTransport({
        route_id: selected.route_id,
        travel_date: query.travel_date,
        passengers: Number(query.passengers) || 1,
        lead_passenger_name: guest.lead_passenger_name,
        lead_passenger_phone: guest.lead_passenger_phone || undefined,
        pickup_time: guest.pickup_time || undefined,
        pickup_address: guest.pickup_address || undefined,
        special_requests: guest.special_requests || undefined,
      });
      toast.success(`Request ${res.data.booking_ref} sent to ${selected.transporter?.company_name || 'transporter'}`);
      setSelected(null);
      loadRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not request vehicle');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Ground network"
        title="Transport"
        description="Published route rates from verified Kashmir transporters. See who has a vehicle free, pick a rate, and send the request."
      />

      {/* ── Search panel, floats over the header band ── */}
      <form onSubmit={search} className="glass-liquid p-5 -mt-10 relative z-20 mx-1 lg:mx-4" style={{ boxShadow: 'var(--shadow-xl)' }}>
        <datalist id="zaal-hubs">{TRANSPORT_HUBS.map((h) => <option key={h} value={h} />)}</datalist>
        <div className="relative z-10 grid grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <Input className="lg:col-span-2" label="From" list="zaal-hubs" icon={MapPin} value={query.from_location} onChange={set('from_location')} required />
          <Input className="lg:col-span-2" label="To" list="zaal-hubs" icon={MapPin} value={query.to_location} onChange={set('to_location')}
                 disabled={query.trip_type === 'full_day_local'} placeholder={query.trip_type === 'full_day_local' ? 'Within town' : ''} />
          <Input className="lg:col-span-2" label="Date" type="date" value={query.travel_date} min={new Date().toISOString().split('T')[0]} onChange={set('travel_date')} required />
          <Select className="lg:col-span-2" label="Trip" value={query.trip_type} onChange={set('trip_type')}>
            {TRIP_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
          <Select className="lg:col-span-2" label="Vehicle" value={query.vehicle_type} onChange={set('vehicle_type')}>
            <option value="">Any vehicle</option>
            {VEHICLE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
          <Input className="lg:col-span-1" label="Guests" type="number" min="1" max="60" value={query.passengers} onChange={set('passengers')} />
          <Button type="submit" size="lg" loading={searching} className="col-span-2 lg:col-span-1 w-full">
            <MagnifyingGlass size={17} weight="bold" />
          </Button>
        </div>
      </form>

      {/* ── Results ── */}
      {searching ? (
        <SkeletonCards count={3} />
      ) : results === null ? null : results.length === 0 ? (
        <div className="card card-static">
          <EmptyState icon={Car} title="No published rates for this route"
            description="Try a different trip type or vehicle, or widen the route. Transporters add rates as they join." />
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-[13px] font-semibold text-[var(--text-secondary)]">
            {results.length} {results.length === 1 ? 'rate' : 'rates'} for {query.from_location}
            {query.trip_type !== 'full_day_local' && query.to_location ? ` to ${query.to_location}` : ''}
          </p>
          {results.map((r, idx) => {
            const VIcon = vehicleIcon(r.vehicle_type);
            const free = r.vehicles_available_now > 0;
            return (
              <Reveal key={r.route_id} delay={Math.min(idx, 6) * 60}>
                <GlassCard surface="card" conic className="group overflow-hidden hover-lift">
                  <div className="relative z-[2] flex flex-col md:flex-row">
                    {/* vehicle tile */}
                    <div className="md:w-[168px] flex-shrink-0 relative zaal-gradient-navy grid place-items-center py-8 md:py-0 overflow-hidden">
                      <div className="absolute inset-0 zaal-mesh opacity-70" />
                      <div className="morph-blob absolute" style={{ width: 130, height: 130, right: -40, top: -40, background: 'radial-gradient(circle, rgba(200,150,62,0.4), transparent 68%)' }} />
                      <div className="relative text-center">
                        <VIcon size={44} weight="light" className="mx-auto transition-transform duration-500 group-hover:scale-110" style={{ color: 'var(--accent-light)' }} />
                        <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.12em] text-white/70">{vehicleLabel(r.vehicle_type)}</p>
                        {r.max_seats > 0 && <p className="text-[11px] text-white/45 mt-0.5">up to {r.max_seats} seats</p>}
                      </div>
                    </div>

                    {/* details */}
                    <div className="flex-1 p-5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-display text-[19px] font-bold tracking-tight">
                          {r.transporter?.company_name || r.transporter?.name}
                        </h3>
                        {r.transporter?.is_verified && (
                          <span className="badge badge-success"><SealCheck size={11} weight="fill" /> Verified</span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mt-2 text-[14px] font-semibold">
                        <span>{r.from_location}</span>
                        {r.to_location && <><ArrowRight size={14} className="text-[var(--accent)]" /><span>{r.to_location}</span></>}
                        <span className="badge badge-accent ml-1">{tripLabel(r.trip_type)}</span>
                      </div>

                      <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-3 text-[12.5px] text-[var(--text-secondary)]">
                        {r.included_km && <span className="flex items-center gap-1.5"><Path size={13} /> {r.included_km} km included</span>}
                        {r.estimated_hours && <span className="flex items-center gap-1.5"><Clock size={13} /> about {r.estimated_hours} h</span>}
                        {r.extra_km_rate && <span className="flex items-center gap-1.5"><CurrencyInr size={13} /> {r.extra_km_rate}/km beyond</span>}
                      </div>

                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {r.driver_allowance_included && <span className="badge badge-primary"><CheckCircle size={11} weight="fill" /> Driver allowance</span>}
                        {r.tolls_and_permits_included && <span className="badge badge-primary"><CheckCircle size={11} weight="fill" /> Tolls and permits</span>}
                      </div>
                      {r.notes && <p className="text-[12.5px] text-[var(--text-secondary)] mt-3 line-clamp-2">{r.notes}</p>}
                    </div>

                    {/* price + action */}
                    <div className="md:w-[220px] flex-shrink-0 p-5 flex md:flex-col items-center md:items-end justify-between gap-3 md:border-l border-[var(--border)]">
                      <div className="md:text-right">
                        <p className="font-display text-gradient-navy tabular" style={{ fontSize: '1.9rem', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05 }}>
                          {platform.formatCurrency(r.rate)}
                        </p>
                        <p className="text-[11.5px] text-[var(--text-muted)] mt-0.5">per vehicle</p>
                        <p className={`mt-2 text-[12px] font-semibold flex items-center gap-1.5 md:justify-end ${free ? 'text-[var(--success)]' : 'text-[var(--text-muted)]'}`}>
                          <span className={`status-dot ${free ? 'is-live' : ''}`} />
                          {free ? `${r.vehicles_available_now} free now` : 'None marked free'}
                        </p>
                        {free && r.bases?.length > 0 && (
                          <p className="text-[11px] text-[var(--text-muted)]">in {r.bases.join(', ')}</p>
                        )}
                      </div>
                      <Button onClick={() => setSelected(r)} className="whitespace-nowrap">
                        Request <ArrowRight size={15} />
                      </Button>
                    </div>
                  </div>
                </GlassCard>
              </Reveal>
            );
          })}
        </div>
      )}

      {/* ── My requests ── */}
      {requests.length > 0 && (
        <div className="card card-static overflow-hidden">
          <div className="px-6 py-4" style={{ borderBottom: '1px solid var(--border)' }}>
            <h2 className="font-display text-[18px] font-bold tracking-tight">Your transport requests</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>Ref</th><th>Route</th><th>Date</th><th>Vehicle</th><th>Status</th><th className="text-right">Rate</th></tr></thead>
              <tbody>
                {requests.slice(0, 10).map((b) => (
                  <tr key={b.id}>
                    <td className="ref-code text-[12.5px]">{b.booking_ref}</td>
                    <td>{b.from_location}{b.to_location ? ` to ${b.to_location}` : ''}</td>
                    <td className="whitespace-nowrap">{platform.formatDateShort(b.travel_date)}</td>
                    <td>{vehicleLabel(b.vehicle_type)}</td>
                    <td><StatusBadge status={b.status} /></td>
                    <td className="text-right font-semibold">{platform.formatCurrency(b.agent_rate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Request modal ── */}
      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="Request this vehicle" size="md">
        {selected && (
          <form onSubmit={send} className="space-y-5">
            <div className="rounded-2xl p-4 flex items-center justify-between gap-3"
                 style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
              <div className="min-w-0">
                <p className="font-semibold truncate">{selected.transporter?.company_name || selected.transporter?.name}</p>
                <p className="text-[12.5px] text-[var(--text-secondary)] flex items-center gap-1.5 flex-wrap">
                  {vehicleLabel(selected.vehicle_type)} · {tripLabel(selected.trip_type)}
                  <span className="flex items-center gap-1"><CalendarBlank size={12} /> {platform.formatDate(query.travel_date)}</span>
                  <span className="flex items-center gap-1"><Users size={12} /> {query.passengers}</span>
                </p>
              </div>
              <p className="font-display text-[22px] font-bold tabular">{platform.formatCurrency(selected.rate)}</p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Lead passenger" value={guest.lead_passenger_name} onChange={(e) => setGuest({ ...guest, lead_passenger_name: e.target.value })} required />
              <Input label="Mobile" value={guest.lead_passenger_phone} onChange={(e) => setGuest({ ...guest, lead_passenger_phone: e.target.value })} placeholder="Optional" />
              <Input label="Pickup time" type="time" value={guest.pickup_time} onChange={(e) => setGuest({ ...guest, pickup_time: e.target.value })} />
              <Input label="Pickup address" value={guest.pickup_address} onChange={(e) => setGuest({ ...guest, pickup_address: e.target.value })} placeholder="Hotel or airport" />
            </div>
            <div>
              <label className="field-label">Notes for the transporter</label>
              <textarea className="input-base min-h-[84px]" value={guest.special_requests}
                        onChange={(e) => setGuest({ ...guest, special_requests: e.target.value })}
                        placeholder="Luggage, child seat, flight number" />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setSelected(null)}>Cancel</Button>
              <Button type="submit" loading={sending}><PaperPlaneTilt size={15} weight="fill" /> Send request</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
