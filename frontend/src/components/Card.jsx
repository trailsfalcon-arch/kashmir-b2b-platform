/** Card. Same props as before (title, subtitle, children, action, className). */
export default function Card({ title, subtitle, children, action, className = '', padded = true }) {
  return (
    <div className={`card card-static overflow-hidden ${className}`}>
      {(title || action) && (
        <div
          className="flex items-center justify-between gap-4 px-6 py-4"
          style={{ borderBottom: '1px solid var(--border)', background: 'linear-gradient(180deg, #fff, var(--surface))' }}
        >
          <div className="min-w-0">
            {title && <h3 className="font-display text-[18px] font-bold tracking-tight text-[var(--text)]">{title}</h3>}
            {subtitle && <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">{subtitle}</p>}
          </div>
          {action && <div className="flex-shrink-0">{action}</div>}
        </div>
      )}
      <div className={padded ? 'p-6' : ''}>{children}</div>
    </div>
  );
}
