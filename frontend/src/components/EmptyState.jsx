/**
 * EmptyState
 * Same props as before (icon, title, description, action).
 * Geometric treatment only: a glass tile on a fine dot grid with a gold ring.
 * No illustrations.
 */
export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="relative flex flex-col items-center justify-center py-14 px-4 text-center overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-dot-grid pointer-events-none"
        style={{ maskImage: 'radial-gradient(circle at center, #000 0%, transparent 62%)', WebkitMaskImage: 'radial-gradient(circle at center, #000 0%, transparent 62%)' }}
      />
      {Icon && (
        <div className="relative mb-5">
          <div
            aria-hidden="true"
            className="absolute -inset-3 rounded-[26px] animate-glow"
            style={{ background: 'radial-gradient(circle, rgba(200,150,62,0.22), transparent 70%)' }}
          />
          <div
            className="relative h-16 w-16 rounded-[20px] grid place-items-center"
            style={{
              background: 'linear-gradient(150deg, #ffffff, var(--surface-alt))',
              border: '1px solid var(--border)',
              boxShadow: 'var(--shadow-md), inset 0 1px 0 #fff, 0 0 0 5px rgba(200,150,62,0.08)',
            }}
          >
            <Icon size={28} weight="duotone" className="text-[var(--accent-text)]" strokeWidth={1.6} />
          </div>
        </div>
      )}
      <h3 className="relative font-display text-[21px] font-bold tracking-tight text-[var(--text)] mb-1.5">{title}</h3>
      {description && (
        <p className="relative text-sm text-[var(--text-secondary)] mb-5 max-w-sm leading-relaxed">{description}</p>
      )}
      {action && <div className="relative">{action}</div>}
    </div>
  );
}
