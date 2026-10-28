import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Command } from 'cmdk';
import { AnimatePresence, motion } from 'motion/react';
import { MagnifyingGlass, SignOut, ArrowRight, CornersOut } from '@phosphor-icons/react';

/** Is this a Mac-style keyboard? Used only for the hint label. */
const isMac = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/**
 * CommandPalette
 * Ctrl+K / Cmd+K jumps anywhere in the portal. It is fed the same navItems and
 * menuItems the layout already renders, so every role gets the right commands
 * without a second route list to keep in sync.
 */
export default function CommandPalette({ navItems = [], menuItems = [], onSignOut, open, setOpen }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);

  useEffect(() => { if (!open) setQuery(''); }, [open]);

  const go = (path) => { setOpen(false); navigate(path); };

  // De-duplicate menu entries that point at a page already listed in nav.
  const navPaths = new Set(navItems.map((n) => n.path));
  const extras = menuItems.filter((m) => !navPaths.has(m.path));

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center pt-[12vh] px-4">
          <motion.div
            className="absolute inset-0"
            style={{ background: 'rgba(7,21,38,0.45)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setOpen(false)}
          />
          <motion.div
            className="relative w-full max-w-xl overflow-hidden"
            style={{
              borderRadius: 20,
              background: 'rgba(255,255,255,0.92)',
              backdropFilter: 'blur(28px) saturate(170%)',
              WebkitBackdropFilter: 'blur(28px) saturate(170%)',
              border: '1px solid rgba(255,255,255,0.8)',
              boxShadow: 'var(--shadow-2xl), 0 0 0 1px rgba(10,29,55,0.05)',
            }}
            initial={{ opacity: 0, y: -14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.985 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
          >
            <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[2px]"
                 style={{ background: 'linear-gradient(90deg, transparent, var(--accent) 35%, var(--accent-light) 65%, transparent)' }} />
            <Command label="Command menu" loop>
              <div className="flex items-center gap-3 px-4" style={{ borderBottom: '1px solid var(--border)' }}>
                <MagnifyingGlass size={18} className="text-[var(--text-muted)] flex-shrink-0" />
                <Command.Input
                  autoFocus
                  value={query}
                  onValueChange={setQuery}
                  placeholder="Jump to a page or action"
                  className="py-4"
                />
                <span className="kbd">Esc</span>
              </div>

              <Command.List className="py-2">
                <Command.Empty>No match for "{query}"</Command.Empty>

                <Command.Group heading="Navigate">
                  {navItems.map((item) => (
                    <Command.Item key={item.path} value={`${item.label} ${item.path}`} onSelect={() => go(item.path)}>
                      <span className="h-8 w-8 rounded-[9px] grid place-items-center flex-shrink-0"
                            style={{ background: 'linear-gradient(150deg,#fff,var(--surface-alt))', border: '1px solid var(--border)' }}>
                        <item.icon size={16} className="text-[var(--primary)]" />
                      </span>
                      <span className="flex-1 font-medium">{item.label}</span>
                      <ArrowRight size={13} className="text-[var(--text-muted)]" />
                    </Command.Item>
                  ))}
                </Command.Group>

                {extras.length > 0 && (
                  <Command.Group heading="Shortcuts">
                    {extras.map((item) => (
                      <Command.Item key={`m-${item.label}`} value={`${item.label} ${item.path}`} onSelect={() => go(item.path)}>
                        <span className="h-8 w-8 rounded-[9px] grid place-items-center flex-shrink-0"
                              style={{ background: 'var(--accent-muted)', border: '1px solid rgba(200,150,62,0.25)' }}>
                          <item.icon size={16} className="text-[var(--accent-text)]" />
                        </span>
                        <span className="flex-1 font-medium">{item.label}</span>
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}

                <Command.Group heading="Account">
                  <Command.Item value="full screen fullscreen" onSelect={() => {
                    setOpen(false);
                    if (document.fullscreenElement) document.exitFullscreen?.();
                    else document.documentElement.requestFullscreen?.();
                  }}>
                    <span className="h-8 w-8 rounded-[9px] grid place-items-center flex-shrink-0 bg-[var(--surface-alt)] border border-[var(--border)]">
                      <CornersOut size={16} className="text-[var(--text-secondary)]" />
                    </span>
                    <span className="flex-1 font-medium">Toggle full screen</span>
                  </Command.Item>
                  {onSignOut && (
                    <Command.Item value="sign out logout" onSelect={() => { setOpen(false); onSignOut(); }}>
                      <span className="h-8 w-8 rounded-[9px] grid place-items-center flex-shrink-0"
                            style={{ background: 'var(--danger-bg)', border: '1px solid rgba(179,38,58,0.18)' }}>
                        <SignOut size={16} className="text-[var(--danger)]" />
                      </span>
                      <span className="flex-1 font-medium text-[var(--danger)]">Sign out</span>
                    </Command.Item>
                  )}
                </Command.Group>
              </Command.List>

              <div className="flex items-center justify-between px-4 py-2.5 text-[11px] text-[var(--text-muted)]"
                   style={{ borderTop: '1px solid var(--border)', background: 'var(--surface)' }}>
                <span className="flex items-center gap-1.5"><span className="kbd">↑</span><span className="kbd">↓</span> to move <span className="kbd ml-2">Enter</span> to open</span>
                <span className="flex items-center gap-1"><span className="kbd">{isMac() ? 'Cmd' : 'Ctrl'}</span><span className="kbd">K</span></span>
              </div>
            </Command>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export const commandHint = () => (isMac() ? 'Cmd K' : 'Ctrl K');
