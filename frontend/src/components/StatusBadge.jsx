/**
 * StatusBadge
 * Replaces the generic yellow-100 / blue-100 Tailwind chips with brand-tuned
 * tones. States that are waiting on someone get a pulsing dot so they read
 * as "needs action" at a glance.
 */
const TONES = {
  success: { bg: 'var(--success-bg)', fg: 'var(--success)', border: 'rgba(45,106,79,0.18)' },
  warning: { bg: 'var(--warning-bg)', fg: 'var(--warning)', border: 'rgba(176,116,10,0.20)' },
  danger:  { bg: 'var(--danger-bg)',  fg: 'var(--danger)',  border: 'rgba(179,38,58,0.18)' },
  info:    { bg: 'var(--info-bg)',    fg: 'var(--primary)', border: 'rgba(10,29,55,0.12)' },
  gold:    { bg: 'var(--accent-muted)', fg: 'var(--accent-text)', border: 'rgba(200,150,62,0.28)' },
  neutral: { bg: 'var(--surface-alt)', fg: 'var(--text-secondary)', border: 'var(--border)' },
};

const STATUS = {
  held:       { tone: 'gold',    live: true },
  pending:    { tone: 'warning', live: true },
  requested:  { tone: 'warning', live: true },
  confirmed:  { tone: 'success' },
  accepted:   { tone: 'success' },
  active:     { tone: 'success' },
  approved:   { tone: 'success' },
  completed:  { tone: 'info' },
  cancelled:  { tone: 'danger' },
  declined:   { tone: 'danger' },
  rejected:   { tone: 'danger' },
  no_show:    { tone: 'danger' },
  expired:    { tone: 'neutral' },
  inactive:   { tone: 'neutral' },
  suspended:  { tone: 'danger' },
  available:  { tone: 'success', live: true },
  on_trip:    { tone: 'info' },
  off_duty:   { tone: 'neutral' },
};

export default function StatusBadge({ status, label }) {
  const key = String(status || '').toLowerCase();
  const conf = STATUS[key] || { tone: 'neutral' };
  const tone = TONES[conf.tone];

  return (
    <span
      className="status-pill"
      style={{ background: tone.bg, color: tone.fg, borderColor: tone.border }}
    >
      <span className={`status-dot ${conf.live ? 'is-live' : ''}`} aria-hidden="true" />
      {label || key.replace(/_/g, ' ') || 'unknown'}
    </span>
  );
}
