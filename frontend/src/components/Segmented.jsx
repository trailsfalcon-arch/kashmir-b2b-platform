import { useId } from 'react';
import { motion } from 'motion/react';

/**
 * Segmented control. The white thumb slides between options on a spring,
 * using a shared layoutId so it animates position rather than popping.
 *
 * options: [{ value, label, icon? }]
 */
export default function Segmented({ options, value, onChange, size = 'md', ariaLabel, disabled = false }) {
  const groupId = useId();
  const pad = size === 'sm' ? 'px-2.5 py-1 text-[11.5px]' : 'px-3.5 py-[7px] text-[12.5px]';

  return (
    <div className="segmented" role="group" aria-label={ariaLabel}>
      {options.map((opt) => {
        const active = opt.value === value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            disabled={disabled}
            onClick={() => !active && onChange(opt.value)}
            className={`${pad} flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50`}
          >
            {active && (
              <motion.span
                layoutId={`seg-${groupId}`}
                className="segmented-thumb"
                transition={{ type: 'spring', stiffness: 520, damping: 38 }}
              />
            )}
            <span className="relative z-[1] flex items-center gap-1.5">
              {Icon && <Icon size={13} weight={active ? 'bold' : 'regular'} />}
              {opt.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
