import { useId } from 'react';

/**
 * Input
 * Same props as before (label, error, className, ...input props).
 * Adds optional `hint` and a leading `icon`, and wires label/error to the
 * input for screen readers.
 */
export default function Input({ label, error, hint, icon: Icon, className = '', id, ...props }) {
  const autoId = useId();
  const inputId = id || autoId;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="field-label capitalize">
          {label}
          {props.required && <span className="text-[var(--accent-text)] ml-0.5">*</span>}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <Icon
            size={16}
            aria-hidden="true"
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
          />
        )}
        <input
          id={inputId}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={`input-base ${Icon ? 'pl-10' : ''}`}
          {...props}
        />
      </div>
      {error ? (
        <p id={`${inputId}-error`} className="field-error">{error}</p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="field-hint">{hint}</p>
      ) : null}
    </div>
  );
}
