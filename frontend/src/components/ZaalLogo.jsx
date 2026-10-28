import React from 'react';

/**
 * ZaalLogo
 * Official brand identity component for Zaal — B2B Network. Kashmir. Connected.
 */
export default function ZaalLogo({
  variant = 'full',
  theme = 'light',
  size = 36,
  animated = true,
  className = '',
}) {
  const isDark = theme === 'dark';
  const navyColor = isDark ? '#ffffff' : '#0a1d37';
  const goldColor = '#c8963e';
  const subtitleColor = isDark ? 'rgba(255,255,255,0.65)' : '#78716c';

  const MeshIcon = () => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`flex-shrink-0 transition-transform duration-300 ${
        animated ? 'hover:scale-105 hover:rotate-1' : ''
      }`}
      style={{ filter: isDark ? 'drop-shadow(0 2px 8px rgba(200,150,62,0.25))' : 'drop-shadow(0 2px 6px rgba(10,29,55,0.12))' }}
      aria-label="Zaal Logo Mark"
    >
      <g transform="translate(50, 50) rotate(45)">
        {/* Row -1 */}
        <rect x="-38" y="-38" width="22" height="22" rx="3" stroke={navyColor} strokeWidth="5.5" fill="none" />
        <rect x="-11" y="-38" width="22" height="22" rx="3" stroke={navyColor} strokeWidth="5.5" fill="none" />
        <rect x="16" y="-38" width="22" height="22" rx="3" stroke={navyColor} strokeWidth="5.5" fill="none" />

        {/* Row 0 (Center) */}
        <rect x="-38" y="-11" width="22" height="22" rx="3" stroke={navyColor} strokeWidth="5.5" fill="none" />
        {/* Core Jewel: Filled Saffron Gold Diamond */}
        <rect x="-11" y="-11" width="22" height="22" rx="3" fill={goldColor} />
        <rect x="16" y="-11" width="22" height="22" rx="3" stroke={navyColor} strokeWidth="5.5" fill="none" />

        {/* Row 1 */}
        <rect x="-38" y="16" width="22" height="22" rx="3" stroke={navyColor} strokeWidth="5.5" fill="none" />
        <rect x="-11" y="16" width="22" height="22" rx="3" stroke={navyColor} strokeWidth="5.5" fill="none" />
        <rect x="16" y="16" width="22" height="22" rx="3" stroke={navyColor} strokeWidth="5.5" fill="none" />
      </g>
    </svg>
  );

  if (variant === 'icon') {
    return (
      <div className={`inline-flex items-center justify-center ${className}`}>
        <MeshIcon />
      </div>
    );
  }

  if (variant === 'horizontal') {
    return (
      <div className={`inline-flex items-center gap-3 ${className}`}>
        <MeshIcon />
        <span
          className="font-serif font-bold text-2xl tracking-tight leading-none"
          style={{ color: navyColor, fontFamily: "var(--font-display)" }}
        >
          Zaal
        </span>
      </div>
    );
  }

  // Full lockup (icon + wordmark + tagline)
  return (
    <div className={`inline-flex items-center gap-3.5 group ${className}`}>
      <div className="relative">
        <MeshIcon />
      </div>
      <div className="flex flex-col justify-center text-left">
        <div className="flex items-baseline gap-2">
          <span
            className="font-serif font-bold text-2xl tracking-tight leading-none"
            style={{ color: navyColor, fontFamily: "var(--font-display)" }}
          >
            Zaal
          </span>
          <span
            className="text-[9px] font-bold tracking-widest uppercase px-1.5 py-0.5 rounded"
            style={{
              background: isDark ? 'rgba(200,150,62,0.2)' : '#f5edd9',
              color: goldColor,
            }}
          >
            B2B
          </span>
        </div>
        <p
          className="text-[9px] font-semibold uppercase tracking-[0.14em] mt-0.5 leading-none"
          style={{ color: subtitleColor }}
        >
          B2B Network · Kashmir · Connected
        </p>
      </div>
    </div>
  );
}
