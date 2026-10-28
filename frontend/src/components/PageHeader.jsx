import { Aurora } from './common/Fx';

/**
 * PageHeader
 * One header treatment for every page: aurora band, eyebrow, Bodoni title,
 * gold rule, optional description and right-aligned actions. Replaces the
 * plain `<h1 className="text-2xl font-bold">` that most pages had.
 */
export default function PageHeader({ eyebrow, title, description, actions, children, compact = false, className = '' }) {
  return (
    <header
      className={`zaal-aurora zaal-grain relative rounded-3xl overflow-hidden ${compact ? 'px-6 py-5' : 'px-6 py-7 lg:px-9 lg:py-8'} ${className}`}
      style={{ border: '1px solid rgba(232,225,213,0.7)', background: 'linear-gradient(160deg, rgba(255,255,255,0.7), rgba(247,243,235,0.55))' }}
    >
      <Aurora variant="light" />
      <div className="absolute inset-0 zaal-mesh-dark opacity-45 pointer-events-none" aria-hidden="true" />

      <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
        <div className="animate-fade-up min-w-0">
          {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
          <h1
            className="font-display text-gradient-navy"
            style={{
              fontSize: compact ? 'clamp(1.6rem, 2.6vw, 2.1rem)' : 'clamp(2rem, 3.6vw, 2.9rem)',
              fontWeight: 800,
              letterSpacing: '-0.03em',
              lineHeight: 1.02,
            }}
          >
            {title}
          </h1>
          <div className="flex items-center gap-[5px] mt-3" aria-hidden="true">
            <span className="rule-gold" />
            <span className="h-[3px] w-3.5 rounded-full bg-[var(--accent)] opacity-35" />
            <span className="h-[3px] w-1.5 rounded-full bg-[var(--accent)] opacity-20" />
          </div>
          {description && (
            <p className="text-[14px] mt-3 max-w-2xl leading-relaxed text-[var(--text-secondary)]">{description}</p>
          )}
        </div>
        {actions && <div className="relative z-10 flex flex-wrap items-center gap-2 animate-fade-up delay-2">{actions}</div>}
      </div>
      {children && <div className="relative z-10 mt-5">{children}</div>}
    </header>
  );
}
