import { useEffect, useRef, useState, useCallback } from 'react';

/* Shared helper: does this user want motion? */
const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* ══════════════════════════════════════════════════
   Aurora
   Slow drifting light field. Purely decorative, so it
   is aria-hidden and animates transform only.
══════════════════════════════════════════════════ */
export function Aurora({ variant = 'light', className = '' }) {
  const layers = variant === 'dark'
    ? [
        { cls: 'aurora-gold', style: { width: '38rem', height: '38rem', top: '-14rem', left: '-12rem' } },
        { cls: 'aurora-blue', style: { width: '34rem', height: '34rem', bottom: '-16rem', right: '-10rem' } },
        { cls: 'aurora-teal', style: { width: '26rem', height: '26rem', top: '38%', left: '46%' } },
      ]
    : [
        { cls: 'aurora-gold', style: { width: '32rem', height: '32rem', top: '-12rem', right: '-8rem', opacity: 0.55 } },
        { cls: 'aurora-blue', style: { width: '28rem', height: '28rem', bottom: '-12rem', left: '-8rem', opacity: 0.35 } },
      ];

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {layers.map((l, i) => (
        <div key={i} className={`aurora-layer ${l.cls}`} style={l.style} />
      ))}
    </div>
  );
}

/* ══════════════════════════════════════════════════
   GlassCard
   Liquid-glass surface with a cursor-following
   specular highlight. Writes --mx / --my which the
   .spotlight rule in index.css reads.
══════════════════════════════════════════════════ */
export function GlassCard({
  as: Tag = 'div',
  dark = false,
  conic = false,
  spotlight = true,
  surface = 'glass', // 'glass' | 'card' — 'card' is opaque, for light pages
  className = '',
  style,
  children,
  ...rest
}) {
  const ref = useRef(null);

  const handleMove = useCallback((e) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, []);

  const base = surface === 'card'
    ? 'card'
    : dark ? 'glass-liquid-dark' : 'glass-liquid';

  const classes = [
    base,
    spotlight ? 'spotlight' : '',
    spotlight && dark ? 'spotlight-dark' : '',
    conic ? 'border-conic' : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <Tag ref={ref} onMouseMove={spotlight ? handleMove : undefined} className={classes} style={style} {...rest}>
      {children}
    </Tag>
  );
}

/* ══════════════════════════════════════════════════
   Reveal
   Fades a block up the first time it enters view.
══════════════════════════════════════════════════ */
export function Reveal({ children, delay = 0, className = '', as: Tag = 'div', ...rest }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion()) { setShown(true); return; }

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={`reveal ${shown ? 'is-visible' : ''} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/* ══════════════════════════════════════════════════
   CountUp
   Eases a number to its value on mount. Falls back to
   the final value instantly under reduced motion.
══════════════════════════════════════════════════ */
export function CountUp({ value = 0, duration = 1400, format, className = '', style }) {
  const target = Number(value) || 0;
  const [display, setDisplay] = useState(() => (prefersReducedMotion() ? target : 0));
  const frame = useRef();

  useEffect(() => {
    if (prefersReducedMotion()) { setDisplay(target); return; }

    const start = performance.now();
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      // easeOutExpo
      const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      setDisplay(target * eased);
      if (t < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [target, duration]);

  const out = format ? format(display) : Math.round(display).toLocaleString('en-IN');
  return <span className={className} style={style}>{out}</span>;
}

/* ══════════════════════════════════════════════════
   ProgressRing
   Animated SVG ring for the occupancy hero.
══════════════════════════════════════════════════ */
export function ProgressRing({ percent = 0, size = 132, stroke = 9 }) {
  const pct = Math.max(0, Math.min(100, Number(percent) || 0));
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const [offset, setOffset] = useState(circumference);

  useEffect(() => {
    const id = requestAnimationFrame(() =>
      setOffset(circumference - (pct / 100) * circumference),
    );
    return () => cancelAnimationFrame(id);
  }, [pct, circumference]);

  return (
    <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
      <circle
        cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke="rgba(255,255,255,0.13)" strokeWidth={stroke}
      />
      <defs>
        <linearGradient id="zaalRing" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%"   stopColor="#c8963e" />
          <stop offset="55%"  stopColor="#f0cd88" />
          <stop offset="100%" stopColor="#d9a22c" />
        </linearGradient>
      </defs>
      <circle
        className="ring-progress"
        cx={size / 2} cy={size / 2} r={r}
        fill="none"
        stroke="url(#zaalRing)"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        style={{ filter: 'drop-shadow(0 0 8px rgba(200,150,62,0.55))' }}
      />
    </svg>
  );
}
