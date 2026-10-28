import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

const SIZES = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

/**
 * Modal
 * Same props as before (isOpen, onClose, title, children, size).
 *
 * Rendered through a portal: several cards use CSS transforms, and a transformed
 * ancestor turns position:fixed into position:absolute, which would trap the
 * modal inside the card. Escape closes, focus moves into the dialog, and the
 * enter and exit are animated rather than popping.
 */
export default function Modal({ isOpen, onClose, title, children, size = 'md' }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const previous = document.activeElement;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    const t = setTimeout(() => panelRef.current?.focus(), 30);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
      clearTimeout(t);
      previous?.focus?.();
    };
  }, [isOpen, onClose]);

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <motion.div
            className="absolute inset-0"
            style={{ background: 'rgba(7,21,38,0.55)', backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === 'string' ? title : undefined}
            tabIndex={-1}
            className={`relative w-full ${SIZES[size] || SIZES.md} max-h-[90vh] overflow-hidden flex flex-col outline-none`}
            style={{
              background: '#fff',
              borderRadius: '22px',
              border: '1px solid rgba(255,255,255,0.8)',
              boxShadow: 'var(--shadow-2xl), 0 0 0 1px rgba(10,29,55,0.04)',
            }}
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32, mass: 0.8 }}
          >
            {/* gold hairline across the top edge */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[3px]"
              style={{ background: 'linear-gradient(90deg, transparent, var(--accent) 30%, var(--accent-light) 70%, transparent)' }}
            />
            <div
              className="flex items-center justify-between px-6 py-4 flex-shrink-0"
              style={{ borderBottom: '1px solid var(--border)', background: 'linear-gradient(180deg, #fff, var(--surface))' }}
            >
              <h2 className="font-display text-[19px] font-bold tracking-tight text-[var(--text)]">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="h-8 w-8 rounded-full grid place-items-center text-[var(--text-secondary)] transition-all duration-200 hover:bg-[var(--surface-alt)] hover:text-[var(--text)] hover:rotate-90"
              >
                <X size={17} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
