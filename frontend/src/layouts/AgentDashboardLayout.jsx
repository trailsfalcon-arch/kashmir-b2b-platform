import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import platform from '../config/platform';
import NotificationBell from '../components/NotificationBell';
import {
  SquaresFour, MagnifyingGlass, ClipboardText, User,
  SignOut, List, CaretRight, CaretDown, Briefcase,
} from '@phosphor-icons/react';

// ── Kashmir logo mark
const KashmirMark = ({ size = 32 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path d="M3 25 L10 11 L14.5 17.5 L19 8 L29 25 Z" fill="currentColor" opacity="0.92" />
    <path d="M3 27.5 Q9 25.5 16 27.5 Q23 29.5 29 27.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.55" />
  </svg>
);

const navItems = [
  { path: '/agent/dashboard',  label: 'Dashboard',     icon: SquaresFour },
  { path: '/agent/search',     label: 'Search Hotels', icon: MagnifyingGlass },
  { path: '/agent/bookings',   label: 'My Bookings',   icon: ClipboardText },
  { path: '/agent/profile',    label: 'Profile',       icon: User },
];

export default function AgentDashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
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

  const userInitial = user?.name?.[0]?.toUpperCase() || 'A';

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--surface)' }}>

      {/* ── Sidebar ── */}
      <aside
        style={{ background: 'var(--sidebar-bg)', borderRight: '1px solid var(--sidebar-border)' }}
        className={`fixed inset-y-0 left-0 z-40 w-[220px] flex flex-col transform transition-transform duration-200 lg:translate-x-0 lg:static ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center gap-3 px-5 py-[18px]" style={{ borderBottom: '1px solid var(--sidebar-border)' }}>
          <div
            className="h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: 'var(--accent)', color: 'white' }}
          >
            <KashmirMark size={20} />
          </div>
          <div className="min-w-0">
            <p className="text-white font-semibold text-[13px] leading-tight truncate">{platform.name}</p>
            <p className="text-[11px] leading-tight truncate" style={{ color: 'var(--sidebar-text)' }}>
              {platform.agent.portalName}
            </p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 pt-4 pb-2 space-y-0.5 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className="relative flex items-center gap-3 px-3 py-[9px] rounded-lg text-[13px] font-medium transition-all"
                style={{
                  color: isActive ? 'var(--sidebar-text-active)' : 'var(--sidebar-text)',
                  background: isActive ? 'rgba(255,255,255,0.08)' : 'transparent',
                }}
                onMouseEnter={e => { if (!isActive) e.currentTarget.style.color = 'rgba(255,255,255,0.85)'; }}
                onMouseLeave={e => { if (!isActive) e.currentTarget.style.color = 'var(--sidebar-text)'; }}
              >
                {isActive && (
                  <span
                    className="absolute left-0 top-[5px] bottom-[5px] w-[3px] rounded-r-full"
                    style={{ background: 'var(--sidebar-accent)' }}
                  />
                )}
                <item.icon size={17} weight={isActive ? 'fill' : 'regular'} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Bottom — user */}
        <div className="px-3 pb-4 pt-2" style={{ borderTop: '1px solid var(--sidebar-border)' }}>
          <Link
            to="/agent/profile"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all"
            style={{ color: 'var(--sidebar-text)' }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = 'white'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--sidebar-text)'; }}
          >
            <div
              className="h-7 w-7 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
              style={{ background: 'var(--accent)' }}
            >
              {userInitial}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-[12.5px] font-medium truncate">{user?.name}</p>
              <p className="text-[11px] truncate" style={{ color: 'var(--sidebar-text)' }}>
                {user?.company_name || user?.email}
              </p>
            </div>
            <CaretRight size={13} className="flex-shrink-0 opacity-40" />
          </Link>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 lg:hidden"
          style={{ background: 'rgba(13,33,55,0.6)' }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Main ── */}
      <div className="flex-1 flex flex-col min-h-screen">

        {/* Header — solid white */}
        <header
          className="sticky top-0 z-20 px-4 lg:px-7 py-3 flex items-center justify-between"
          style={{
            background: 'white',
            borderBottom: '1px solid var(--border)',
            boxShadow: 'var(--shadow-xs)',
          }}
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 rounded-lg"
              style={{ color: 'var(--text-secondary)' }}
            >
              <List size={20} />
            </button>
            <p className="hidden lg:block text-sm" style={{ color: 'var(--text-secondary)' }}>
              Welcome,{' '}
              <span className="font-semibold" style={{ color: 'var(--text)' }}>{user?.name}</span>
              {user?.company_name && (
                <span style={{ color: 'var(--text-secondary)' }}> · {user.company_name}</span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick search */}
            <button
              onClick={() => navigate('/agent/search')}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
              style={{
                color: 'var(--primary)',
                background: 'var(--info-bg)',
                border: '1px solid rgba(26,58,92,0.12)',
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(26,58,92,0.1)'}
              onMouseLeave={e => e.currentTarget.style.background = 'var(--info-bg)'}
            >
              <MagnifyingGlass size={13} weight="bold" />
              Search Hotels
            </button>

            <NotificationBell />

            {/* Avatar dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl transition-colors"
                style={{ background: dropdownOpen ? 'var(--surface-alt)' : 'transparent' }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-alt)'}
                onMouseLeave={e => { if (!dropdownOpen) e.currentTarget.style.background = 'transparent'; }}
              >
                <div
                  className="h-8 w-8 rounded-full flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
                  style={{ background: 'linear-gradient(135deg, var(--primary-dark), var(--primary))' }}
                >
                  {userInitial}
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-[13px] font-semibold leading-tight" style={{ color: 'var(--text)' }}>
                    {user?.name}
                  </p>
                  <p className="text-[11px] leading-tight" style={{ color: 'var(--text-secondary)' }}>
                    {platform.agent.portalName}
                  </p>
                </div>
                <CaretDown
                  size={13}
                  weight="bold"
                  style={{
                    color: 'var(--text-muted)',
                    transform: dropdownOpen ? 'rotate(180deg)' : 'none',
                    transition: 'transform 0.15s',
                  }}
                />
              </button>

              {dropdownOpen && (
                <div
                  className="absolute right-0 top-full mt-2 w-60 py-1.5 z-50"
                  style={{
                    background: 'white',
                    border: '1px solid var(--border)',
                    borderRadius: '12px',
                    boxShadow: 'var(--shadow-lg)',
                  }}
                >
                  <div className="px-4 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
                    <div className="flex items-center gap-3">
                      <div
                        className="h-9 w-9 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0"
                        style={{ background: 'linear-gradient(135deg, var(--primary-dark), var(--primary))' }}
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
                    {[
                      { label: 'My Profile',   icon: User,          path: '/agent/profile' },
                      { label: 'My Bookings',  icon: ClipboardText, path: '/agent/bookings' },
                    ].map(item => (
                      <button
                        key={item.label}
                        onClick={() => { setDropdownOpen(false); navigate(item.path); }}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-[13px] transition-colors text-left"
                        style={{ color: 'var(--text)' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-alt)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <item.icon size={15} style={{ color: 'var(--text-secondary)', flexShrink: 0 }} />
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <div className="pt-1" style={{ borderTop: '1px solid var(--border)' }}>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-[13px] transition-colors text-left"
                      style={{ color: 'var(--danger)' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--danger-bg)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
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

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-7">
          {children}
        </main>
      </div>
    </div>
  );
}
