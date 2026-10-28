import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Envelope, Copy, WhatsappLogo, ArrowClockwise, Prohibit, Buildings, User,
  CheckCircle, LinkSimple, PaperPlaneTilt, Clock,
} from '@phosphor-icons/react';
import toast from 'react-hot-toast';
import { inviteHotel, listInvites, resendInvite, revokeInvite } from '../../api/admin';
import { MARKET_CATEGORIES, ACCOMMODATION_TYPES } from '../../config/hotelConfig';
import platform from '../../config/platform';
import PageHeader from '../../components/PageHeader';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Select from '../../components/Select';
import StatusBadge from '../../components/StatusBadge';
import Segmented from '../../components/Segmented';
import EmptyState from '../../components/EmptyState';
import { SkeletonList } from '../../components/Skeleton';

const EMPTY_FORM = {
  hotel_name: '', city: 'Srinagar', area: '', address: '',
  owner_name: '', owner_email: '', owner_phone: '',
  market_category: 'standard', accommodation_type: 'hotel', mark_verified: true,
};

const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
function relative(date) {
  if (!date) return '';
  const days = Math.round((new Date(date) - Date.now()) / 86400000);
  if (Math.abs(days) < 1) {
    const hours = Math.round((new Date(date) - Date.now()) / 3600000);
    return rtf.format(hours, 'hour');
  }
  return rtf.format(days, 'day');
}

/** Rebuild a wa.me link around an edited message, keeping the original number. */
function waLink(baseUrl, message) {
  const number = (baseUrl || '').match(/wa\.me\/(\d+)/)?.[1];
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : baseUrl;
}

export default function AdminInvites() {
  const [invites, setInvites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [share, setShare] = useState(null);      // last created / resent invite payload
  const [message, setMessage] = useState('');
  const [filter, setFilter] = useState('all');
  const [busyId, setBusyId] = useState(null);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const load = async () => {
    try {
      const res = await listInvites();
      setInvites(res.data.invites || []);
    } catch {
      toast.error('Failed to load invites');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const openShare = (payload, heading) => {
    setShare({ ...payload, heading });
    setMessage(payload.whatsapp_message || '');
  };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await inviteHotel(form);
      openShare(res.data, `${res.data.hotel?.hotel_name || 'Listing'} is ready`);
      toast.success('Invite created');
      setForm(EMPTY_FORM);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create invite');
    } finally {
      setSaving(false);
    }
  };

  const resend = async (inv) => {
    setBusyId(inv.user_id);
    try {
      const res = await resendInvite(inv.user_id);
      openShare(res.data, `New link for ${inv.hotel_name}`);
      toast.success('Fresh link generated');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not resend');
    } finally {
      setBusyId(null);
    }
  };

  const revoke = async (inv) => {
    if (!window.confirm(`Revoke the invite for ${inv.hotel_name}? The current link will stop working.`)) return;
    setBusyId(inv.user_id);
    try {
      await revokeInvite(inv.user_id);
      toast.success('Invite revoked');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not revoke');
    } finally {
      setBusyId(null);
    }
  };

  const copy = async (text, what) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${what} copied`);
    } catch {
      toast.error('Clipboard is blocked in this browser');
    }
  };

  const counts = useMemo(() => ({
    all: invites.length,
    pending: invites.filter((i) => i.state === 'pending').length,
    accepted: invites.filter((i) => i.state === 'accepted').length,
    expired: invites.filter((i) => i.state === 'expired').length,
  }), [invites]);

  const visible = filter === 'all' ? invites : invites.filter((i) => i.state === filter);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Supply onboarding"
        title="Hotel invites"
        description="Create the listing from your call or visit, then hand it to the owner with a personal link. They set a password and only add rooms and rates."
        actions={
          <div className="flex gap-2">
            {[
              { k: 'pending', label: 'Pending', tone: 'var(--warning)' },
              { k: 'accepted', label: 'Live', tone: 'var(--success)' },
            ].map((s) => (
              <div key={s.k} className="glass-panel rounded-2xl px-4 py-2.5 min-w-[96px]">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]">{s.label}</p>
                <p className="font-display text-[26px] font-bold leading-none mt-1 tabular" style={{ color: s.tone }}>{counts[s.k]}</p>
              </div>
            ))}
          </div>
        }
      />

      <div className="grid xl:grid-cols-5 gap-6">
        {/* ── Create ── */}
        <form onSubmit={submit} className="card card-static xl:col-span-3 overflow-hidden">
          <div className="px-6 py-4 flex items-center gap-3" style={{ borderBottom: '1px solid var(--border)', background: 'linear-gradient(180deg,#fff,var(--surface))' }}>
            <span className="h-9 w-9 rounded-xl grid place-items-center zaal-gradient-navy shadow-[var(--shadow-md)]">
              <PaperPlaneTilt size={17} weight="fill" className="text-[var(--accent-light)]" />
            </span>
            <div>
              <h2 className="font-display text-[18px] font-bold tracking-tight">New invite</h2>
              <p className="text-[12.5px] text-[var(--text-secondary)]">Creates the account and listing in one step</p>
            </div>
          </div>

          <div className="p-6 space-y-6">
            <fieldset>
              <legend className="section-label mb-3 flex items-center gap-2"><Buildings size={13} /> Property</legend>
              <div className="grid md:grid-cols-2 gap-4">
                <Input label="Hotel name" value={form.hotel_name} onChange={set('hotel_name')} required placeholder="Chinar Retreat" />
                <Select label="City" value={form.city} onChange={set('city')} required>
                  {platform.regions.map((r) => (
                    <optgroup key={r.id} label={r.name}>
                      {r.cities.map((c) => <option key={c} value={c}>{c}</option>)}
                    </optgroup>
                  ))}
                </Select>
                <Input label="Area" value={form.area} onChange={set('area')} placeholder="Boulevard Road" />
                <Input label="Address" value={form.address} onChange={set('address')} placeholder="Optional" />
                <Select label="Market category" value={form.market_category} onChange={set('market_category')}>
                  {MARKET_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </Select>
                <Select label="Property type" value={form.accommodation_type} onChange={set('accommodation_type')}>
                  {ACCOMMODATION_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </Select>
              </div>
            </fieldset>

            <fieldset>
              <legend className="section-label mb-3 flex items-center gap-2"><User size={13} /> Owner</legend>
              <div className="grid md:grid-cols-3 gap-4">
                <Input label="Name" value={form.owner_name} onChange={set('owner_name')} required />
                <Input label="Email" type="email" value={form.owner_email} onChange={set('owner_email')} required />
                <Input label="Mobile" value={form.owner_phone} onChange={set('owner_phone')} required placeholder="98XXXXXXXX" hint="Used for the WhatsApp link" />
              </div>
            </fieldset>

            <label className="flex items-start gap-3 p-4 rounded-2xl cursor-pointer transition-colors hover:bg-[var(--surface-alt)]"
                   style={{ border: '1px solid var(--border)', background: 'var(--surface)' }}>
              <input type="checkbox" checked={form.mark_verified} onChange={set('mark_verified')}
                     className="mt-0.5 h-4 w-4 accent-[var(--primary)]" />
              <span>
                <span className="block text-[13.5px] font-semibold">I have confirmed this property directly</span>
                <span className="block text-[12.5px] text-[var(--text-secondary)] mt-0.5">
                  Marks the account verified so they can add rates immediately. Documents can still be collected later.
                </span>
              </span>
            </label>

            <div className="flex justify-end">
              <Button type="submit" loading={saving} size="lg">
                <Envelope size={17} weight="bold" /> Create invite
              </Button>
            </div>
          </div>
        </form>

        {/* ── Share panel ── */}
        <div className="xl:col-span-2">
          <AnimatePresence mode="wait">
            {share?.invite_url ? (
              <motion.div
                key={share.invite_url}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                className="glass-liquid-dark zaal-grain p-6 text-white xl:sticky xl:top-24"
              >
                <div aria-hidden="true" className="absolute inset-0 zaal-mesh opacity-60 pointer-events-none" />
                <div className="relative z-10 space-y-5">
                  <div className="flex items-center gap-2 text-[var(--accent-light)]">
                    <CheckCircle size={18} weight="fill" />
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em]">Ready to send</p>
                  </div>
                  <h3 className="font-display text-[24px] font-bold leading-tight">{share.heading}</h3>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-white/50 mb-2">Personal link</p>
                    <div className="flex items-center gap-2 rounded-xl p-2 pl-3" style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.14)' }}>
                      <LinkSimple size={15} className="text-white/50 flex-shrink-0" />
                      <p className="font-mono text-[12px] truncate flex-1 text-white/85">{share.invite_url}</p>
                      <button type="button" onClick={() => copy(share.invite_url, 'Link')}
                              className="h-8 px-3 rounded-lg text-[12px] font-semibold flex items-center gap-1.5 transition-colors"
                              style={{ background: 'rgba(255,255,255,0.14)' }}>
                        <Copy size={13} /> Copy
                      </button>
                    </div>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-white/50 mb-2">WhatsApp message</p>
                    <textarea
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      rows={8}
                      className="w-full rounded-xl p-3 text-[12.5px] leading-relaxed text-white/90 outline-none resize-y focus:ring-2 focus:ring-[var(--accent)]"
                      style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.14)' }}
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <a
                      href={waLink(share.whatsapp_url, message)}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-accent sheen flex-1"
                    >
                      <WhatsappLogo size={17} weight="fill" /> Open in WhatsApp
                    </a>
                    <button type="button" onClick={() => copy(message, 'Message')}
                            className="h-[42px] px-4 rounded-xl text-[13px] font-semibold flex items-center gap-1.5"
                            style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.16)' }}>
                      <Copy size={14} /> Copy text
                    </button>
                  </div>
                  {share.expires_at && (
                    <p className="text-[11.5px] text-white/45 flex items-center gap-1.5">
                      <Clock size={12} /> Link expires {relative(share.expires_at)}
                    </p>
                  )}
                </div>
              </motion.div>
            ) : (
              <motion.div key="placeholder" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                          className="card card-static h-full min-h-[320px] grid place-items-center">
                <EmptyState
                  icon={WhatsappLogo}
                  title="Share panel"
                  description="Create or resend an invite and the personal link and WhatsApp message appear here, ready to paste into your groups."
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Pipeline ── */}
      <div className="card card-static overflow-hidden">
        <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-3" style={{ borderBottom: '1px solid var(--border)' }}>
          <div>
            <h2 className="font-display text-[18px] font-bold tracking-tight">Pipeline</h2>
            <p className="text-[12.5px] text-[var(--text-secondary)]">Every property you have invited, and where it stands</p>
          </div>
          <Segmented
            ariaLabel="Filter invites"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: `All ${counts.all}` },
              { value: 'pending', label: `Pending ${counts.pending}` },
              { value: 'accepted', label: `Live ${counts.accepted}` },
              { value: 'expired', label: `Expired ${counts.expired}` },
            ]}
          />
        </div>

        {loading ? (
          <div className="p-4"><SkeletonList rows={4} /></div>
        ) : visible.length === 0 ? (
          <EmptyState icon={Envelope} title="Nothing here yet" description="Invites you send will be tracked here until the owner activates their listing." />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Owner</th>
                  <th>Status</th>
                  <th>Invited</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                <AnimatePresence initial={false}>
                  {visible.map((i, idx) => (
                    <motion.tr
                      key={i.user_id}
                      layout
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0, transition: { delay: Math.min(idx, 8) * 0.03 } }}
                      exit={{ opacity: 0 }}
                    >
                      <td>
                        <p className="font-semibold">{i.hotel_name}</p>
                        <p className="text-[12px] text-[var(--text-secondary)]">{i.city}</p>
                      </td>
                      <td>
                        <p className="font-medium">{i.owner_name}</p>
                        <p className="text-[12px] text-[var(--text-secondary)]">{i.owner_email}</p>
                      </td>
                      <td>
                        <StatusBadge
                          status={i.state === 'accepted' ? 'active' : i.state}
                          label={i.state === 'accepted' ? 'Live' : i.state}
                        />
                      </td>
                      <td className="text-[12.5px] text-[var(--text-secondary)] whitespace-nowrap">
                        {relative(i.invited_at)}
                        {i.state === 'pending' && i.expires_at && (
                          <span className="block text-[11.5px] text-[var(--text-muted)]">expires {relative(i.expires_at)}</span>
                        )}
                      </td>
                      <td>
                        <div className="flex justify-end gap-1.5">
                          {i.whatsapp_url && (
                            <a href={i.whatsapp_url} target="_blank" rel="noreferrer" title="Message on WhatsApp"
                               className="h-8 w-8 grid place-items-center rounded-lg transition-colors hover:bg-[var(--success-bg)] text-[var(--success)]">
                              <WhatsappLogo size={17} weight="fill" />
                            </a>
                          )}
                          {i.state !== 'accepted' && (
                            <>
                              <Button size="sm" variant="secondary" loading={busyId === i.user_id} onClick={() => resend(i)}>
                                <ArrowClockwise size={13} /> Resend
                              </Button>
                              {i.state === 'pending' && (
                                <Button size="sm" variant="ghost" onClick={() => revoke(i)} className="text-[var(--danger)]">
                                  <Prohibit size={13} /> Revoke
                                </Button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
