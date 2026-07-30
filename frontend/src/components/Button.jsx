export default function Button({ children, variant = 'primary', size = 'md', loading, className = '', ...props }) {
  const base = 'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-[var(--primary)] text-white hover:bg-[var(--primary-light)] focus:ring-[var(--primary)]',
    secondary: 'bg-white text-[var(--text)] border border-[var(--border)] hover:bg-[var(--surface-alt)] focus:ring-[var(--primary)]',
    accent: 'bg-[var(--accent)] text-white hover:bg-[var(--accent-light)] focus:ring-[var(--accent)]',
    danger: 'bg-[var(--danger)] text-white hover:bg-red-700 focus:ring-red-500',
    ghost: 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-alt)]',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} disabled={loading || props.disabled} {...props}>
      {loading && <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />}
      {children}
    </button>
  );
}
