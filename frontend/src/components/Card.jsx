export default function Card({ title, subtitle, children, action, className = '' }) {
  return (
    <div className={`bg-white rounded-xl border border-[var(--border)] shadow-sm ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <div>
            {title && <h3 className="text-lg font-semibold text-[var(--text)]">{title}</h3>}
            {subtitle && <p className="text-sm text-[var(--text-secondary)] mt-0.5">{subtitle}</p>}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      <div className="p-6">{children}</div>
    </div>
  );
}
