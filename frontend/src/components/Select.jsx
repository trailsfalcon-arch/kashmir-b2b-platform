import { useId } from 'react';

/** Select. Same props as before (label, error, children, className). */
export default function Select({ label, error, hint, children, className = '', id, ...props }) {
  const autoId = useId();
  const selectId = id || autoId;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={selectId} className="field-label capitalize">
          {label}
          {props.required && <span className="text-[var(--accent-text)] ml-0.5">*</span>}
        </label>
      )}
      <select
        id={selectId}
        aria-invalid={error ? 'true' : undefined}
        className="input-base cursor-pointer"
        {...props}
      >
        {children}
      </select>
      {error ? <p className="field-error">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
}
