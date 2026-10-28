/**
 * LoadingSpinner
 * Same props as before (size). A branded loader: the zaal mesh mark with its
 * gold core breathing, inside a thin rotating gold arc.
 */
const DIM = { sm: 28, md: 44, lg: 64 };

export default function LoadingSpinner({ size = 'md', label = 'Loading' }) {
  const d = DIM[size] || DIM.md;

  return (
    <div className="flex flex-col items-center justify-center p-10 gap-3" role="status" aria-live="polite">
      <div className="relative" style={{ width: d, height: d }}>
        <svg width={d} height={d} viewBox="0 0 50 50" className="absolute inset-0 animate-spin" style={{ animationDuration: '1.1s' }} aria-hidden="true">
          <circle cx="25" cy="25" r="22" fill="none" stroke="var(--border)" strokeWidth="2.5" />
          <circle
            cx="25" cy="25" r="22" fill="none"
            stroke="url(#zaalSpinGrad)" strokeWidth="2.5" strokeLinecap="round"
            strokeDasharray="42 140"
          />
          <defs>
            <linearGradient id="zaalSpinGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#c8963e" />
              <stop offset="100%" stopColor="#f0cd88" />
            </linearGradient>
          </defs>
        </svg>
        <svg width={d} height={d} viewBox="0 0 100 100" className="absolute inset-0" aria-hidden="true">
          <g transform="translate(50 50) rotate(45) scale(0.52)">
            {[-27, 0, 27].flatMap((y) => [-27, 0, 27].map((x) => (
              x === 0 && y === 0 ? null : (
                <rect key={`${x}${y}`} x={x - 10} y={y - 10} width="20" height="20" rx="3"
                  fill="none" stroke="var(--primary)" strokeWidth="5" opacity="0.85" />
              )
            )))}
            <rect x="-10" y="-10" width="20" height="20" rx="3" fill="var(--accent)" className="animate-glow" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
          </g>
        </svg>
      </div>
      {size !== 'sm' && <span className="sr-only">{label}</span>}
    </div>
  );
}
