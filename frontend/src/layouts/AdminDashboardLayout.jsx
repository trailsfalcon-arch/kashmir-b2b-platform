import { useState, useEffect, useRef } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import NotificationBell from '../components/NotificationBell';
import {
  SquaresFour, Users, Buildings, ShieldCheck,
  SignOut, List, CaretDown, Gear,
} from '@phosphor-icons/react';

// ── Kashmir logo mark
const KashmirMark = ({ size = 32 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path d="M3 25 L10 11 L14.5 17.5 L19 8 L29 25 Z" fill="currentColor" opacity="0.92" />
    <path d="M3 27.5 Q9 25.5 16 27.5 Q23 29.5 29 27.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.55" />
  </svg>
);

const navItems = [
  { path: '/admin/dashboard', label: 'Dashboard', icon: SquaresFour },
  { path: '/admin/agents',    label: 'Agents',    icon: Users },
  { path: '/admin/hotels',    label: 'Hotels',    icon: Buildings },
];

export default function AdminDashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    setSidebarOpen(false);
    setDropdownOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    setDropdownOpen(false);
    logout();
    navigate('/login');
  };

  const userInitial = user?.name?.[0]?.toUpperCase() || 'A';

  // Admin uses a distinct red-tinted sidebar to differentiate from hotel/agent
  const ADMIN_SIDEBAR = '#180d0d';
  const ADMIN_ACCENT = '#e53e3e';

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--surface)' }}>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          style={{ background: 'rgba(13,33,55,0.6)' }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar ── */}
      <aside
        style={{ background: ADMIN_SIDEBAR, borderRight: '1px solid rgba(255,255,255,0.06)' }}
        className={`fixed inset-y-0 left-0 z-50 w-[220px] flex flex-col transform transition-transform duration-200 lg:translate-x-0 lg:static ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div
          className="flex items-center gap-3 px-5 py-[18px]"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}
        >
          <div
            className="h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: ADMIN_ACCENT, color: 'white' }}
          >
            <ShieldCheck size={18} weight="fill" />
          </div>
          <div className="min-w-0">
            <p className="text-white font-semibold text-[13px] leading-tight">B2B Travel Platform</p>
            <p className="text-[11px] leading-tight" style={{ color: 'rgba(255,255,255,0.4)' }}>Admin Panel</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 pt-4 pb-2 space-y-0.5">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `relative flex items-center gap-3 px-3 py-[9px] rounded-lg text-[13px] font-medium transition-all ${
                  isActive ? 'nav-item-active' : ''
                }`
              }
              style={({ isActive }) => ({
                color: isActive ? 'white' : 'rgba(255,255,255,0.5)',
                background: isActive ? 'rgba(255,255,255,0.08)' : 'transparent',
              })}
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      className="absolute left-0 top-[5px] bottom-[5px] w-[3px] rounded-r-full"
                      style={{ background: ADMIN_ACCENT }}
                    />
                  )}
                  <item.icon size={17} weight={isActive ? 'fill' : 'regular'} />
                  {item.label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Bottom — user */}
        <div
          className="px-3 pb-4 pt-3"
          style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
        >
          <div className="flex items-center justify-between px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="text-white text-[12.5px] font-medium truncate">{user?.name || 'Admin'}</p>
              <p className="text-[11px] truncate" style={{ color: 'rgba(255,255,255,0.4)' }}>{user?.email}</p>
            </div>
            <button
              onClick={handleLogout}
              title="Sign out"
              className="p-1.5 rounded-lg transition-colors flex-shrink-0"
              style={{ color: 'rgba(255,255,255,0.4)' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; e.currentTarget.style.color = 'white'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.4)'; }}
            >
              <SignOut size={16} />
            </button>
          </div>
        </div>
      </aside>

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
            <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Welcome,{' '}
              <span className="font-semibold" style={{ color: 'var(--text)' }}>{user?.name}</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <NotificationBell />

            {/* Profile dropdown */}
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
                  style={{ background: `linear-gradient(135deg, #7f1d1d, ${ADMIN_ACCENT})` }}
                >
                  {userInitial}
                </div>
                <div className="hidden sm:block text-left">
                  <p className="text-[13px] font-semibold leading-tight" style={{ color: 'var(--text)' }}>
                    {user?.name}
                  </p>
                  <p className="text-[11px] leading-tight" style={{ color: 'var(--text-secondary)' }}>
                    Admin Panel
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
                        style={{ background: `linear-gradient(135deg, #7f1d1d, ${ADMIN_ACCENT})` }}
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
                      { label: 'Dashboard',     icon: SquaresFour, path: '/admin/dashboard' },
                      { label: 'Manage Agents', icon: Users,        path: '/admin/agents' },
                      { label: 'Manage Hotels', icon: Buildings,    path: '/admin/hotels' },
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
        <main className="flex-1 p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
