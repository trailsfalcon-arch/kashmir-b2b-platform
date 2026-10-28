import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import NotificationBell from '../components/NotificationBell';
import ZaalLogo from '../components/ZaalLogo';
import { SignOut, List, CaretRight, CaretDown, MagnifyingGlass } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import CommandPalette, { commandHint } from '../components/CommandPalette';

/**
 * PortalShell
 * One chrome for all three portals. Hotel, Agent and Admin previously kept
 * three near-identical copies of this markup, which is how they drifted apart
 * visually. They are now thin configs over this component.
 */
export default function PortalShell({
  navItems = [],
  menuItems = [],
  brandHome = '/',
  profilePath = '/',
  portalName = '',
  sectionLabel = 'Menu',
  fallbackInitial = 'Z',
  children,
}) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const dropdownRef = useRef(null);

  const handleLogout = () => {
    setDropdownOpen(false);
    logout();
    navigate('/login');
  };

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    setDropdownOpen(false);
    setSidebarOpen(false);
  }, [location.pathname]);

  const userInitial = user?.name?.[0]?.toUpperCase() || fallbackInitial;

  return (
    <div className="min-h-screen flex">

      {/* ══ Sidebar ══ */}
      <aside
        className={`zaal-gradient-navy fixed inset-y-0 left-0 z-40 w-[248px] flex flex-col transform transition-transform duration-300 lg:translate-x-0 lg:static ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ borderRight: '1px solid var(--sidebar-border)', boxShadow: 'var(--shadow-xl)' }}
      >
        <div className="absolute inset-0 zaal-mesh opacity-60 pointer-events-none" />
        <div
          className="absolute -top-16 -left-10 w-56 h-56 rounded-full pointer-events-none animate-glow"
          style={{ background: 'radial-gradient(circle, rgba(200,150,62,0.22) 0%, transparent 70%)' }}
        />

        <div
          className="relative px-5 py-5"
          style={{ borderBottom: '1px solid var(--sidebar-border)', background: 'rgba(0,0,0,0.16)' }}
        >
          <Link to={brandHome} className="block focus:outline-none transition-transform duration-300 hover:scale-[1.03]">
            <ZaalLogo variant="full" theme="dark" size={32} />
          </Link>
        </div>

        <nav className="relative flex-1 px-3 pt-5 pb-2 space-y-1 overflow-y-auto">
          <p className="section-label px-3 pb-2" style={{ color: 'rgba(255,255,255,0.30)' }}>
            {sectionLabel}
          </p>
          {navItems.map((item, i) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={isActive ? 'page' : undefined}
                className={`nav-item animate-fade-up flex items-center gap-3 px-3 py-[10px] rounded-xl text-[13px] font-medium ${
                  isActive ? 'nav-item-active' : ''
                }`}
                style={{
                  color: isActive ? 'var(--sidebar-text-active)' : 'var(--sidebar-text)',
                  animationDelay: `${i * 0.04}s`,
                }}
                onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.color = 'rgba(255,255,255,0.92)'; }}
                onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.color = 'var(--sidebar-text)'; }}
              >
                <item.icon size={17} weight={isActive ? 'fill' : 'regular'} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="relative px-3 pb-4 pt-3" style={{ borderTop: '1px solid var(--sidebar-border)' }}>
          <Link
            to={profilePath}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-300"
            style={{ color: 'var(--sidebar-text)' }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255,255,255,0.07)';
              e.currentTarget.style.color = '#fff';
              e.currentTarget.style.transform = 'translateX(3px)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
              e.currentTarget.style.color = 'var(--sidebar-text)';
              e.currentTarget.style.transform = 'translateX(0)';
            }}
          >
            <div
              className="h-8 w-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
              style={{
                background: 'linear-gradient(135deg, #c8963e 0%, #d9a22c 100%)',
                boxShadow: '0 4px 12px rgba(200,150,62,0.40)',
              }}
            >
              {userInitial}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-[12.5px] font-semibold truncate">{user?.name}</p>
              <p className="text-[11px] truncate" style={{ color: 'rgba(255,255,255,0.45)' }}>
                {user?.email}
              </p>
            </div>
            <CaretRight size={13} className="flex-shrink-0 opacity-40" />
          </Link>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 lg:hidden backdrop-blur-sm"
          style={{ background: 'rgba(7,21,38,0.60)' }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ══ Main ══ */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <header
          className="glass-panel sticky top-0 z-20 px-4 lg:px-7 py-3 flex items-center justify-between"
          style={{ borderRadius: 0, borderLeft: 'none', borderRight: 'none', borderTop: 'none' }}
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-1.5 rounded-lg transition-colors hover:bg-[var(--surface-alt)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              <List size={20} />
            </button>
            <p className="hidden xl:block text-sm" style={{ color: 'var(--text-secondary)' }}>
              Welcome back,{' '}
              <span className="font-semibold" style={{ color: 'var(--text)' }}>{user?.name}</span>
            </p>

            {/* Command palette trigger */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="group flex items-center gap-2.5 pl-3 pr-2 py-2 rounded-xl text-[13px] transition-all duration-200 xl:ml-4 sm:min-w-[260px]"
              style={{
                background: 'rgba(255,255,255,0.7)',
                border: '1px solid var(--border)',
                color: 'var(--text-muted)',
                boxShadow: 'var(--shadow-xs), inset 0 1px 0 #fff',
              }}
            >
              <MagnifyingGlass size={15} className="transition-colors group-hover:text-[var(--accent-text)]" />
              <span className="hidden sm:inline flex-1 text-left">Jump to anything</span>
              <span className="hidden sm:flex items-center gap-1 ml-auto">
                {commandHint().split(' ').map((k) => <span key={k} className="kbd">{k}</span>)}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <NotificationBell />

            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                aria-expanded={dropdownOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl transition-all duration-200 hover-lift"
                style={{ background: dropdownOpen ? 'var(--surface-alt)' : 'transparent' }}
              >
                <div
                  className="h-8 w-8 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
                  style={{
                    background: 'linear-gradient(135deg, #0a1d37 0%, #16365c 100%)',
                    boxShadow: '0 4px 12px rgba(10,29,55,0.30)',
                  }}
                >
                  {userInitial}
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-[13px] font-semibold leading-tight" style={{ color: 'var(--text)' }}>
                    {user?.name}
                  </p>
                  <p className="text-[11px] leading-tight" style={{ color: 'var(--text-secondary)' }}>
                    {portalName}
                  </p>
                </div>
                <CaretDown
                  size={13}
                  weight="bold"
                  style={{
                    color: 'var(--text-muted)',
                    transform: dropdownOpen ? 'rotate(180deg)' : 'none',
                    transition: 'transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                />
              </button>

              {dropdownOpen && (
                <div
                  role="menu"
                  className="card-elevated animate-fade-up absolute right-0 top-full mt-2 w-64 py-1.5 z-50 overflow-hidden"
                  style={{ boxShadow: 'var(--shadow-2xl)' }}
                >
                  <div className="px-4 py-3.5" style={{ borderBottom: '1px solid var(--border)' }}>
                    <div className="flex items-center gap-3">
                      <div
                        className="h-10 w-10 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0"
                        style={{
                          background: 'linear-gradient(135deg, #0a1d37 0%, #16365c 100%)',
                          boxShadow: '0 4px 12px rgba(10,29,55,0.30)',
                        }}
                      >
                        {userInitial}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold truncate" style={{ color: 'var(--text)' }}>
                          {user?.name}
                        </p>
                        <p className="text-[11px] truncate" style={{ color: 'var(--text-secondary)' }}>
                          {user?.email}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="py-1">
                    {menuItems.map((item) => (
                      <button
                        key={item.label}
                        role="menuitem"
                        onClick={() => { setDropdownOpen(false); navigate(item.path); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-[13px] text-left transition-all duration-200"
                        style={{ color: 'var(--text)' }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'var(--surface-alt)';
                          e.currentTarget.style.paddingLeft = '20px';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent';
                          e.currentTarget.style.paddingLeft = '16px';
                        }}
                      >
                        <item.icon size={15} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <div className="pt-1" style={{ borderTop: '1px solid var(--border)' }}>
                    <button
                      role="menuitem"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-[13px] text-left transition-all duration-200"
                      style={{ color: 'var(--danger)' }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'var(--danger-bg)';
                        e.currentTarget.style.paddingLeft = '20px';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.paddingLeft = '16px';
                      }}
                    >
                      <SignOut size={15} style={{ flexShrink: 0 }} />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 lg:p-7">
          {/* Each route fades and rises in. Enter only, so navigation is never delayed. */}
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>

      <CommandPalette
        open={paletteOpen}
        setOpen={setPaletteOpen}
        navItems={navItems}
        menuItems={menuItems}
        onSignOut={handleLogout}
      />
    </div>
  );
}
