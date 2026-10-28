/**
 * Button
 * Same props as before (variant, size, loading, className), now rendered through
 * the design-system classes so every page picks up the new depth and motion.
 * Utilities passed in className win, because the .btn-* classes live in the
 * components cascade layer.
 */
const VARIANTS = {
  primary:   'btn-primary sheen',
  accent:    'btn-accent sheen',
  danger:    'btn-danger',
  secondary: 'btn-ghost',
  ghost:     'btn-quiet',
};

const SIZES = {
  sm: 'px-3 py-1.5 text-[12.5px] rounded-[10px] gap-1.5',
  md: '',
  lg: 'px-6 py-3 text-[15px] rounded-[14px]',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  type = 'button',
  ...props
}) {
  const disabled = loading || props.disabled;

  return (
    <button
      type={type}
      {...props}
      disabled={disabled}
      aria-busy={loading || undefined}
      className={`${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || ''} focus-visible:outline-none focus-visible:shadow-[var(--ring-focus)] ${className}`}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin"
          style={{ opacity: 0.85 }}
        />
      )}
      {children}
    </button>
  );
}
