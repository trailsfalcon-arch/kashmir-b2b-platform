/**
 * PasswordStrength
 * Four-segment meter. Scores length and character variety; it is guidance,
 * not a gate. The server still enforces its own minimum.
 */
export function scorePassword(pw = '') {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(s, 4);
}

const LABELS = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];
const COLORS = ['var(--border-strong)', '#b3263a', '#b0740a', '#3a8563', '#2d6a4f'];

export default function PasswordStrength({ password }) {
  const score = scorePassword(password);
  if (!password) return null;
  return (
    <div className="mt-2" aria-live="polite">
      <div className="flex gap-1.5">
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className="h-1.5 flex-1 rounded-full transition-all duration-500"
                style={{ background: i <= score ? COLORS[score] : 'var(--surface-sunken)', transform: `scaleY(${i <= score ? 1 : 0.7})` }} />
        ))}
      </div>
      <p className="mt-1.5 text-[11.5px] font-semibold" style={{ color: COLORS[score] }}>{LABELS[score]}</p>
    </div>
  );
}
