import ZaalLogo from './ZaalLogo';
import { Aurora } from './common/Fx';

/**
 * AuthShell
 * Split layout for every signed-out screen: the navy aurora brand panel on the
 * left (same language as the login page), the form on the right.
 */
export default function AuthShell({ eyebrow, headline, accent, blurb, children }) {
  return (
    <div className="min-h-screen flex">
      <aside className="hidden lg:flex lg:w-[46%] relative overflow-hidden zaal-gradient-navy zaal-aurora zaal-grain">
        <Aurora variant="dark" />
        <div className="absolute inset-0 zaal-mesh opacity-70 pointer-events-none" />
        <div className="morph-blob absolute pointer-events-none"
             style={{ left: '-7rem', top: '22%', width: '20rem', height: '20rem', background: 'radial-gradient(circle, rgba(200,150,62,0.22) 0%, transparent 68%)' }} />
        <div className="absolute -right-28 top-1/2 -translate-y-1/2 opacity-[0.07] animate-spin-slow pointer-events-none">
          <div className="w-[28rem] h-[28rem] border-[3px] border-white rotate-45" style={{ borderRadius: '3rem' }} />
        </div>

        <div className="relative z-10 flex flex-col justify-between w-full px-12 xl:px-16 py-12">
          <ZaalLogo variant="full" theme="dark" size={42} />
          <div className="animate-fade-up">
            {eyebrow && <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--accent-light)] mb-4">{eyebrow}</p>}
            <h2 className="font-display text-white text-4xl xl:text-[3.1rem] font-bold leading-[1.06] tracking-tight"
                style={{ textShadow: '0 6px 28px rgba(0,0,0,0.3)' }}>
              {headline}
              {accent && <><br /><span className="shimmer-text">{accent}</span></>}
            </h2>
            {blurb && <p className="text-white/55 text-[15px] max-w-md leading-relaxed mt-6">{blurb}</p>}
          </div>
          <p className="text-white/30 text-xs tracking-wide">Verified hotels, agents and transporters across Kashmir</p>
        </div>
      </aside>

      <main className="flex-1 flex items-center justify-center px-6 py-12 relative zaal-gradient-surface">
        <div className="absolute inset-0 zaal-mesh-dark opacity-40 pointer-events-none" aria-hidden="true" />
        <div className="w-full max-w-sm relative z-10 animate-fade-up">
          <div className="lg:hidden mb-9"><ZaalLogo variant="full" theme="light" size={36} /></div>
          {children}
        </div>
      </main>
    </div>
  );
}
