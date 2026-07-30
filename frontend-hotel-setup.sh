#!/bin/bash

# ============================================================
# KASHMIR B2B PLATFORM — FRONTEND SETUP
# Hotel Dashboard (React + Vite + Tailwind CSS)
# Run from the kashmir-b2b-platform root folder (NOT backend)
# ============================================================

echo ""
echo "============================================"
echo "  Frontend: Hotel Dashboard Setup"
echo "  React + Vite + Tailwind CSS"
echo "============================================"
echo ""

# Create Vite project
echo "📦 Creating React project with Vite..."
npm create vite@latest frontend -- --template react
cd frontend

echo ""
echo "📦 Installing dependencies..."
npm install
npm install react-router-dom axios react-hot-toast lucide-react
npm install -D tailwindcss @tailwindcss/vite

echo ""
echo "⚙️  Configuring Vite..."

cat > vite.config.js << 'EOF'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
})
EOF

echo "⚙️  Configuring Tailwind..."

cat > src/index.css << 'EOF'
@import "tailwindcss";

/* ── Kashmir B2B Design System ── */
:root {
  --primary: #1e3a5f;
  --primary-light: #2d5a8e;
  --primary-dark: #0f2440;
  --accent: #e8913a;
  --accent-light: #f4a84d;
  --surface: #f8fafc;
  --surface-alt: #f1f5f9;
  --border: #e2e8f0;
  --text: #1e293b;
  --text-secondary: #64748b;
  --success: #059669;
  --warning: #d97706;
  --danger: #dc2626;
}

body {
  font-family: 'DM Sans', system-ui, -apple-system, sans-serif;
  background: var(--surface);
  color: var(--text);
}

@import url('https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700&display=swap');

/* Scrollbar */
::-webkit-scrollbar { width: 6px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }

/* Toast overrides */
.toast-success { background: var(--success) !important; }
.toast-error { background: var(--danger) !important; }
EOF

echo "✅ Tailwind configured"

# ══════════════════════════════════════════════
# API CLIENT
# ══════════════════════════════════════════════
echo ""
echo "🌐 Creating API client..."

mkdir -p src/api

cat > src/api/client.js << 'EOF'
import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

// Attach token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  },
);

export default api;
EOF

cat > src/api/auth.js << 'EOF'
import api from './client';

export const login = (data) => api.post('/auth/login', data);
export const register = (data) => api.post('/auth/register', data);
export const getProfile = () => api.get('/auth/profile');
EOF

cat > src/api/hotels.js << 'EOF'
import api from './client';

export const createHotel = (data) => api.post('/hotels', data);
export const getMyHotel = () => api.get('/hotels/my-hotel');
export const updateHotel = (id, data) => api.patch(`/hotels/${id}`, data);
EOF

cat > src/api/roomTypes.js << 'EOF'
import api from './client';

export const createRoomType = (data) => api.post('/room-types', data);
export const getRoomTypes = (hotelId) => api.get(`/room-types/hotel/${hotelId}`);
export const updateRoomType = (id, data) => api.patch(`/room-types/${id}`, data);
export const deleteRoomType = (id) => api.delete(`/room-types/${id}`);
EOF

cat > src/api/rateCards.js << 'EOF'
import api from './client';

export const bulkCreateRates = (data) => api.post('/room-type-rates/bulk', data);
export const getMyRateCards = () => api.get('/room-type-rates/my-rates');
export const getRatesForRoomType = (roomTypeId) => api.get(`/room-type-rates/room-type/${roomTypeId}`);
export const updateRateCard = (id, data) => api.patch(`/room-type-rates/${id}`, data);
export const deleteRateCard = (id) => api.delete(`/room-type-rates/${id}`);
EOF

cat > src/api/inventory.js << 'EOF'
import api from './client';

export const setInventory = (data) => api.post('/inventory', data);
export const checkAvailability = (params) => api.get('/inventory/check', { params });
EOF

cat > src/api/bookings.js << 'EOF'
import api from './client';

export const getHotelBookings = (status) =>
  api.get('/bookings/hotel-bookings', { params: status ? { status } : {} });
export const confirmBooking = (id, data) => api.patch(`/bookings/${id}/hotel-confirm`, data);
export const cancelBooking = (id, data) => api.patch(`/bookings/${id}/cancel`, data);
export const checkIn = (id) => api.patch(`/bookings/${id}/check-in`);
export const checkOut = (id) => api.patch(`/bookings/${id}/check-out`);
EOF

cat > src/api/ratePlans.js << 'EOF'
import api from './client';

export const createRatePlan = (data) => api.post('/rate-plans', data);
export const getMyRatePlans = () => api.get('/rate-plans/my-rate-plans');
export const updateRatePlan = (id, data) => api.patch(`/rate-plans/${id}`, data);
export const deleteRatePlan = (id) => api.delete(`/rate-plans/${id}`);
EOF

echo "✅ API client created"

# ══════════════════════════════════════════════
# AUTH CONTEXT
# ══════════════════════════════════════════════
echo "🔐 Creating Auth context..."

mkdir -p src/contexts

cat > src/contexts/AuthContext.jsx << 'EOF'
import { createContext, useContext, useState, useEffect } from 'react';
import { login as loginApi } from '../api/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const res = await loginApi({ email, password });
    const { user: u, access_token } = res.data;
    localStorage.setItem('token', access_token);
    localStorage.setItem('user', JSON.stringify(u));
    setToken(access_token);
    setUser(u);
    return u;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
EOF

echo "✅ Auth context created"

# ══════════════════════════════════════════════
# SHARED COMPONENTS
# ══════════════════════════════════════════════
echo "🧩 Creating shared components..."

mkdir -p src/components

cat > src/components/LoadingSpinner.jsx << 'EOF'
export default function LoadingSpinner({ size = 'md' }) {
  const s = size === 'sm' ? 'h-5 w-5' : size === 'lg' ? 'h-10 w-10' : 'h-7 w-7';
  return (
    <div className="flex items-center justify-center p-8">
      <div className={`${s} animate-spin rounded-full border-3 border-[var(--border)] border-t-[var(--primary)]`} />
    </div>
  );
}
EOF

cat > src/components/StatusBadge.jsx << 'EOF'
const colors = {
  held: 'bg-yellow-100 text-yellow-800',
  pending: 'bg-blue-100 text-blue-800',
  confirmed: 'bg-green-100 text-green-800',
  cancelled: 'bg-red-100 text-red-800',
  completed: 'bg-gray-100 text-gray-800',
  expired: 'bg-gray-100 text-gray-500',
  no_show: 'bg-orange-100 text-orange-800',
  active: 'bg-green-100 text-green-800',
  inactive: 'bg-gray-100 text-gray-500',
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colors[status] || 'bg-gray-100 text-gray-600'}`}>
      {status?.replace(/_/g, ' ')}
    </span>
  );
}
EOF

cat > src/components/Card.jsx << 'EOF'
export default function Card({ title, subtitle, children, action, className = '' }) {
  return (
    <div className={`bg-white rounded-xl border border-[var(--border)] shadow-sm ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)]">
          <div>
            {title && <h3 className="text-lg font-semibold text-[var(--text)]">{title}</h3>}
            {subtitle && <p className="text-sm text-[var(--text-secondary)] mt-0.5">{subtitle}</p>}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      <div className="p-6">{children}</div>
    </div>
  );
}
EOF

cat > src/components/Button.jsx << 'EOF'
export default function Button({ children, variant = 'primary', size = 'md', loading, className = '', ...props }) {
  const base = 'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-[var(--primary)] text-white hover:bg-[var(--primary-light)] focus:ring-[var(--primary)]',
    secondary: 'bg-white text-[var(--text)] border border-[var(--border)] hover:bg-[var(--surface-alt)] focus:ring-[var(--primary)]',
    accent: 'bg-[var(--accent)] text-white hover:bg-[var(--accent-light)] focus:ring-[var(--accent)]',
    danger: 'bg-[var(--danger)] text-white hover:bg-red-700 focus:ring-red-500',
    ghost: 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-alt)]',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} disabled={loading || props.disabled} {...props}>
      {loading && <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />}
      {children}
    </button>
  );
}
EOF

cat > src/components/Input.jsx << 'EOF'
export default function Input({ label, error, className = '', ...props }) {
  return (
    <div className={className}>
      {label && <label className="block text-sm font-medium text-[var(--text)] mb-1.5">{label}</label>}
      <input
        className={`w-full px-3 py-2 rounded-lg border text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent ${error ? 'border-red-400 bg-red-50' : 'border-[var(--border)] bg-white'}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
EOF

cat > src/components/Select.jsx << 'EOF'
export default function Select({ label, error, children, className = '', ...props }) {
  return (
    <div className={className}>
      {label && <label className="block text-sm font-medium text-[var(--text)] mb-1.5">{label}</label>}
      <select
        className={`w-full px-3 py-2 rounded-lg border text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent ${error ? 'border-red-400 bg-red-50' : 'border-[var(--border)] bg-white'}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
EOF

cat > src/components/Modal.jsx << 'EOF'
import { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({ isOpen, onClose, title, children, size = 'md' }) {
  useEffect(() => {
    if (isOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  if (!isOpen) return null;

  const sizes = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative bg-white rounded-xl shadow-xl w-full ${sizes[size]} max-h-[90vh] overflow-y-auto`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border)] sticky top-0 bg-white rounded-t-xl z-10">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-[var(--surface-alt)] transition-colors">
            <X size={20} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
EOF

cat > src/components/EmptyState.jsx << 'EOF'
export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      {Icon && <Icon size={48} className="text-[var(--border)] mb-4" />}
      <h3 className="text-lg font-medium text-[var(--text)] mb-1">{title}</h3>
      {description && <p className="text-sm text-[var(--text-secondary)] mb-4 max-w-sm">{description}</p>}
      {action}
    </div>
  );
}
EOF

echo "✅ Shared components created"

# ══════════════════════════════════════════════
# DASHBOARD LAYOUT
# ══════════════════════════════════════════════
echo "📐 Creating dashboard layout..."

mkdir -p src/layouts

cat > src/layouts/DashboardLayout.jsx << 'EOF'
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  Hotel, BedDouble, CreditCard, Calendar, ClipboardList,
  Users, LogOut, Menu, X, ChevronRight, Mountain
} from 'lucide-react';

const navItems = [
  { path: '/hotel/dashboard', label: 'Dashboard', icon: Hotel },
  { path: '/hotel/room-types', label: 'Room Types', icon: BedDouble },
  { path: '/hotel/rate-cards', label: 'Rate Cards', icon: CreditCard },
  { path: '/hotel/inventory', label: 'Inventory', icon: Calendar },
  { path: '/hotel/bookings', label: 'Bookings', icon: ClipboardList },
  { path: '/hotel/rate-plans', label: 'Agent Rate Plans', icon: Users },
];

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-[var(--surface)]">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-[var(--primary-dark)] transform transition-transform duration-200 lg:translate-x-0 lg:static ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-white/10">
          <div className="h-9 w-9 bg-[var(--accent)] rounded-lg flex items-center justify-center">
            <Mountain size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-white font-bold text-sm leading-tight">Kashmir B2B</h1>
            <p className="text-white/50 text-xs">Hotel Portal</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="mt-4 px-3 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-white/15 text-white'
                    : 'text-white/60 hover:bg-white/10 hover:text-white'
                }`}
              >
                <item.icon size={18} />
                {item.label}
                {isActive && <ChevronRight size={14} className="ml-auto" />}
              </Link>
            );
          })}
        </nav>

        {/* User */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-white/10">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-8 w-8 rounded-full bg-[var(--accent)] flex items-center justify-center text-white text-sm font-bold">
              {user?.name?.[0] || 'H'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium truncate">{user?.name}</p>
              <p className="text-white/50 text-xs truncate">{user?.email}</p>
            </div>
          </div>
          <button onClick={handleLogout} className="flex items-center gap-2 w-full px-3 py-2 text-sm text-white/60 hover:text-white hover:bg-white/10 rounded-lg transition-colors">
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-h-screen lg:ml-0">
        {/* Top bar */}
        <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-[var(--border)] px-4 lg:px-8 py-3">
          <div className="flex items-center justify-between">
            <button onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg hover:bg-[var(--surface-alt)]">
              <Menu size={20} />
            </button>
            <div className="hidden lg:block">
              <p className="text-sm text-[var(--text-secondary)]">
                Welcome back, <span className="text-[var(--text)] font-medium">{user?.name}</span>
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-[var(--text-secondary)] bg-[var(--surface-alt)] px-3 py-1 rounded-full">Hotel Portal</span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
EOF

echo "✅ Dashboard layout created"

# ══════════════════════════════════════════════
# LOGIN PAGE
# ══════════════════════════════════════════════
echo "🔑 Creating Login page..."

mkdir -p src/pages/auth

cat > src/pages/auth/LoginPage.jsx << 'EOF'
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Mountain, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name}!`);
      if (user.role === 'hotel') navigate('/hotel/dashboard');
      else if (user.role === 'agent') navigate('/agent/dashboard');
      else navigate('/admin/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-[var(--primary-dark)] relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[var(--primary-dark)] via-[var(--primary)] to-[var(--primary-light)] opacity-90" />
        <div className="relative z-10 flex flex-col justify-center px-16">
          <div className="flex items-center gap-3 mb-8">
            <div className="h-12 w-12 bg-[var(--accent)] rounded-xl flex items-center justify-center">
              <Mountain size={28} className="text-white" />
            </div>
            <div>
              <h1 className="text-white text-2xl font-bold">Kashmir B2B</h1>
              <p className="text-white/60 text-sm">Travel Platform</p>
            </div>
          </div>
          <h2 className="text-white text-4xl font-bold leading-tight mb-4">
            Manage your hotel.<br />Grow your business.
          </h2>
          <p className="text-white/60 text-lg max-w-md">
            Set rates, manage inventory, receive bookings from verified travel agents — all in one place.
          </p>
          <div className="mt-12 grid grid-cols-3 gap-4">
            {[['500+', 'Agents'], ['150+', 'Hotels'], ['10K+', 'Bookings']].map(([num, label]) => (
              <div key={label} className="bg-white/10 rounded-xl p-4 backdrop-blur-sm">
                <p className="text-white text-2xl font-bold">{num}</p>
                <p className="text-white/50 text-sm">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right panel - Login form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="h-10 w-10 bg-[var(--primary)] rounded-lg flex items-center justify-center">
              <Mountain size={22} className="text-white" />
            </div>
            <h1 className="text-xl font-bold text-[var(--text)]">Kashmir B2B</h1>
          </div>

          <h2 className="text-2xl font-bold text-[var(--text)] mb-1">Sign in</h2>
          <p className="text-[var(--text-secondary)] text-sm mb-8">Enter your credentials to access your dashboard</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@hotel.com"
                required
                className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--text)] mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent pr-10"
                />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]">
                  {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-[var(--primary)] text-white rounded-lg font-medium text-sm hover:bg-[var(--primary-light)] transition-colors disabled:opacity-50 flex items-center justify-center"
            >
              {loading ? <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" /> : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
EOF

echo "✅ Login page created"

# ══════════════════════════════════════════════
# HOTEL PAGES
# ══════════════════════════════════════════════
echo "🏨 Creating Hotel Dashboard pages..."

mkdir -p src/pages/hotel

# ── Dashboard Overview ──
cat > src/pages/hotel/HotelDashboard.jsx << 'EOF'
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMyHotel } from '../../api/hotels';
import { getHotelBookings } from '../../api/bookings';
import Card from '../../components/Card';
import StatusBadge from '../../components/StatusBadge';
import Button from '../../components/Button';
import LoadingSpinner from '../../components/LoadingSpinner';
import { BedDouble, ClipboardList, Calendar, TrendingUp, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function HotelDashboard() {
  const [hotel, setHotel] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [noHotel, setNoHotel] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const hotelRes = await getMyHotel();
      setHotel(hotelRes.data);
      const bookingsRes = await getHotelBookings();
      setBookings(bookingsRes.data);
    } catch (err) {
      if (err.response?.status === 404) setNoHotel(true);
      else toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <LoadingSpinner size="lg" />;

  if (noHotel) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="h-16 w-16 bg-[var(--accent)]/10 rounded-2xl flex items-center justify-center mb-4">
          <AlertCircle size={32} className="text-[var(--accent)]" />
        </div>
        <h2 className="text-xl font-bold mb-2">Set up your hotel</h2>
        <p className="text-[var(--text-secondary)] mb-6 text-center max-w-sm">
          You haven't created a hotel profile yet. Set it up to start receiving bookings.
        </p>
        <Button onClick={() => navigate('/hotel/setup')}>Create Hotel Profile</Button>
      </div>
    );
  }

  const pending = bookings.filter(b => b.status === 'pending');
  const confirmed = bookings.filter(b => b.status === 'confirmed');
  const today = new Date().toISOString().split('T')[0];
  const todayCheckins = bookings.filter(b => b.status === 'confirmed' && b.check_in === today);

  const stats = [
    { label: 'Pending Bookings', value: pending.length, icon: ClipboardList, color: 'text-blue-600 bg-blue-50' },
    { label: 'Confirmed', value: confirmed.length, icon: Calendar, color: 'text-green-600 bg-green-50' },
    { label: "Today's Check-ins", value: todayCheckins.length, icon: TrendingUp, color: 'text-amber-600 bg-amber-50' },
    { label: 'Total Bookings', value: bookings.length, icon: BedDouble, color: 'text-purple-600 bg-purple-50' },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-[var(--text)]">{hotel.hotel_name}</h1>
        <p className="text-[var(--text-secondary)] text-sm">{hotel.city} • {hotel.star_rating} Star • {hotel.address}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border border-[var(--border)] p-4">
            <div className="flex items-center gap-3">
              <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${stat.color}`}>
                <stat.icon size={20} />
              </div>
              <div>
                <p className="text-2xl font-bold text-[var(--text)]">{stat.value}</p>
                <p className="text-xs text-[var(--text-secondary)]">{stat.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pending bookings */}
      {pending.length > 0 && (
        <Card title="Action Required" subtitle={`${pending.length} bookings waiting for your confirmation`}>
          <div className="space-y-3">
            {pending.slice(0, 5).map((b) => (
              <div key={b.id} className="flex items-center justify-between p-3 rounded-lg bg-[var(--surface-alt)]">
                <div>
                  <p className="text-sm font-medium">{b.guest_name}</p>
                  <p className="text-xs text-[var(--text-secondary)]">{b.check_in} → {b.check_out} • {b.rooms} rooms</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={b.status} />
                  <Button size="sm" onClick={() => navigate('/hotel/bookings')}>View</Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
EOF

# ── Room Types Page ──
cat > src/pages/hotel/RoomTypesPage.jsx << 'EOF'
import { useState, useEffect } from 'react';
import { getMyHotel } from '../../api/hotels';
import { getRoomTypes, createRoomType, deleteRoomType } from '../../api/roomTypes';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';
import { BedDouble, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function RoomTypesPage() {
  const [hotel, setHotel] = useState(null);
  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', base_price: '', max_adults: 2, max_children: 1, total_rooms: 1, amenities: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const h = await getMyHotel();
      setHotel(h.data);
      const rt = await getRoomTypes(h.data.id);
      setRoomTypes(rt.data);
    } catch (err) {
      toast.error('Failed to load room types');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createRoomType({
        ...form,
        base_price: Number(form.base_price),
        max_adults: Number(form.max_adults),
        max_children: Number(form.max_children),
        total_rooms: Number(form.total_rooms),
        amenities: form.amenities.split(',').map(a => a.trim()).filter(Boolean),
      });
      toast.success('Room type created!');
      setShowModal(false);
      setForm({ name: '', description: '', base_price: '', max_adults: 2, max_children: 1, total_rooms: 1, amenities: '' });
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      await deleteRoomType(id);
      toast.success('Deleted');
      loadData();
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  if (loading) return <LoadingSpinner size="lg" />;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Room Types</h1>
          <p className="text-sm text-[var(--text-secondary)]">Manage your room categories</p>
        </div>
        <Button onClick={() => setShowModal(true)}><Plus size={16} className="mr-1.5" /> Add Room Type</Button>
      </div>

      {roomTypes.length === 0 ? (
        <EmptyState
          icon={BedDouble}
          title="No room types yet"
          description="Create your first room type to start setting rates and inventory."
          action={<Button onClick={() => setShowModal(true)}>Create Room Type</Button>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {roomTypes.map((rt) => (
            <div key={rt.id} className="bg-white rounded-xl border border-[var(--border)] p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="h-10 w-10 bg-[var(--primary)]/10 rounded-lg flex items-center justify-center">
                  <BedDouble size={20} className="text-[var(--primary)]" />
                </div>
                <button onClick={() => handleDelete(rt.id, rt.name)} className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 transition-colors">
                  <Trash2 size={16} />
                </button>
              </div>
              <h3 className="font-semibold text-[var(--text)] mb-1">{rt.name}</h3>
              <p className="text-xs text-[var(--text-secondary)] mb-3 line-clamp-2">{rt.description}</p>
              <div className="flex flex-wrap gap-2 mb-3">
                <span className="text-xs bg-[var(--surface-alt)] px-2 py-1 rounded">Base: ₹{Number(rt.base_price).toLocaleString()}</span>
                <span className="text-xs bg-[var(--surface-alt)] px-2 py-1 rounded">{rt.total_rooms} rooms</span>
                <span className="text-xs bg-[var(--surface-alt)] px-2 py-1 rounded">{rt.max_adults} adults</span>
              </div>
              {rt.amenities?.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {rt.amenities.slice(0, 4).map((a) => (
                    <span key={a} className="text-xs text-[var(--text-secondary)] bg-[var(--surface)] px-2 py-0.5 rounded-full border border-[var(--border)]">{a}</span>
                  ))}
                  {rt.amenities.length > 4 && <span className="text-xs text-[var(--text-secondary)]">+{rt.amenities.length - 4}</span>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Add Room Type" size="md">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Room Name" placeholder="e.g. Deluxe Room" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} required />
          <Input label="Description" placeholder="Lake view with balcony..." value={form.description} onChange={(e) => setForm({...form, description: e.target.value})} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Base Price (₹)" type="number" placeholder="5000" value={form.base_price} onChange={(e) => setForm({...form, base_price: e.target.value})} required />
            <Input label="Total Rooms" type="number" placeholder="10" value={form.total_rooms} onChange={(e) => setForm({...form, total_rooms: e.target.value})} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Max Adults" type="number" value={form.max_adults} onChange={(e) => setForm({...form, max_adults: e.target.value})} />
            <Input label="Max Children" type="number" value={form.max_children} onChange={(e) => setForm({...form, max_children: e.target.value})} />
          </div>
          <Input label="Amenities (comma separated)" placeholder="AC, TV, WiFi, Lake View" value={form.amenities} onChange={(e) => setForm({...form, amenities: e.target.value})} />
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setShowModal(false)} className="flex-1">Cancel</Button>
            <Button type="submit" loading={saving} className="flex-1">Create</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
EOF

# ── Rate Cards Page ──
cat > src/pages/hotel/RateCardsPage.jsx << 'EOF'
import { useState, useEffect } from 'react';
import { getMyHotel } from '../../api/hotels';
import { getRoomTypes } from '../../api/roomTypes';
import { getRatesForRoomType, bulkCreateRates, updateRateCard } from '../../api/rateCards';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Select from '../../components/Select';
import LoadingSpinner from '../../components/LoadingSpinner';
import { CreditCard, Check } from 'lucide-react';
import toast from 'react-hot-toast';

const MEAL_PLANS = ['EP', 'CP', 'MAP', 'AP'];
const MP_LABELS = { EP: 'Room Only', CP: 'Bed & Breakfast', MAP: 'Half Board', AP: 'Full Board' };

export default function RateCardsPage() {
  const [hotel, setHotel] = useState(null);
  const [roomTypes, setRoomTypes] = useState([]);
  const [selectedRT, setSelectedRT] = useState(null);
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadHotel(); }, []);

  const loadHotel = async () => {
    try {
      const h = await getMyHotel();
      setHotel(h.data);
      const rt = await getRoomTypes(h.data.id);
      setRoomTypes(rt.data);
      if (rt.data.length > 0) {
        setSelectedRT(rt.data[0]);
        await loadRates(rt.data[0].id);
      }
    } catch (err) {
      toast.error('Failed to load');
    } finally {
      setLoading(false);
    }
  };

  const loadRates = async (roomTypeId) => {
    try {
      const res = await getRatesForRoomType(roomTypeId);
      const existing = res.data;
      // Build full 4-plan array with defaults for missing plans
      const rateMap = {};
      existing.forEach(r => { rateMap[r.meal_plan] = r; });
      const fullRates = MEAL_PLANS.map(mp => rateMap[mp] || {
        meal_plan: mp, single_rate: '', double_rate: '', triple_rate: '',
        extra_bed_charge: 0, child_with_bed_rate: 0, child_no_bed_rate: 0, infant_rate: 0,
        single_available: true, double_available: true, triple_available: true, quad_available: false,
        _isNew: true,
      });
      setRates(fullRates);
    } catch (err) {
      setRates(MEAL_PLANS.map(mp => ({
        meal_plan: mp, single_rate: '', double_rate: '', triple_rate: '',
        extra_bed_charge: 0, child_with_bed_rate: 0, child_no_bed_rate: 0, infant_rate: 0,
        single_available: true, double_available: true, triple_available: true, quad_available: false,
        _isNew: true,
      })));
    }
  };

  const handleRTChange = async (rtId) => {
    const rt = roomTypes.find(r => r.id === rtId);
    setSelectedRT(rt);
    setLoading(true);
    await loadRates(rtId);
    setLoading(false);
  };

  const updateRate = (idx, field, value) => {
    const updated = [...rates];
    updated[idx] = { ...updated[idx], [field]: value };
    setRates(updated);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const toCreate = rates.filter(r => r.single_rate && r.double_rate).map(r => ({
        room_type_id: selectedRT.id,
        meal_plan: r.meal_plan,
        single_rate: Number(r.single_rate),
        double_rate: Number(r.double_rate),
        triple_rate: r.triple_rate ? Number(r.triple_rate) : undefined,
        extra_bed_charge: Number(r.extra_bed_charge) || 0,
        child_with_bed_rate: Number(r.child_with_bed_rate) || 0,
        child_no_bed_rate: Number(r.child_no_bed_rate) || 0,
        infant_rate: Number(r.infant_rate) || 0,
        single_available: true,
        double_available: true,
        triple_available: !!r.triple_rate,
        quad_available: false,
      }));

      if (toCreate.length === 0) {
        toast.error('Fill at least single and double rates');
        return;
      }

      await bulkCreateRates({ rates: toCreate });
      toast.success(`${toCreate.length} rate cards saved!`);
      await loadRates(selectedRT.id);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner size="lg" />;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Rate Cards</h1>
          <p className="text-sm text-[var(--text-secondary)]">Set prices for each meal plan and occupancy type</p>
        </div>
      </div>

      {roomTypes.length === 0 ? (
        <Card><p className="text-[var(--text-secondary)]">Create room types first before setting rates.</p></Card>
      ) : (
        <>
          {/* Room Type Selector */}
          <div className="mb-6">
            <Select label="Select Room Type" value={selectedRT?.id || ''} onChange={(e) => handleRTChange(e.target.value)}>
              {roomTypes.map(rt => <option key={rt.id} value={rt.id}>{rt.name} — Base ₹{Number(rt.base_price).toLocaleString()}</option>)}
            </Select>
          </div>

          {/* Rate Cards Grid */}
          <div className="space-y-4 mb-6">
            {rates.map((rate, idx) => (
              <div key={rate.meal_plan} className="bg-white rounded-xl border border-[var(--border)] p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-8 w-8 bg-[var(--primary)]/10 rounded-lg flex items-center justify-center">
                    <CreditCard size={16} className="text-[var(--primary)]" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-sm">{rate.meal_plan}</h3>
                    <p className="text-xs text-[var(--text-secondary)]">{MP_LABELS[rate.meal_plan]}</p>
                  </div>
                  {!rate._isNew && <Check size={16} className="ml-auto text-green-500" />}
                </div>
                <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
                  <Input label="Single ₹" type="number" placeholder="3500" value={rate.single_rate} onChange={(e) => updateRate(idx, 'single_rate', e.target.value)} />
                  <Input label="Double ₹" type="number" placeholder="4500" value={rate.double_rate} onChange={(e) => updateRate(idx, 'double_rate', e.target.value)} />
                  <Input label="Triple ₹" type="number" placeholder="5500" value={rate.triple_rate || ''} onChange={(e) => updateRate(idx, 'triple_rate', e.target.value)} />
                  <Input label="Extra Bed ₹" type="number" placeholder="1200" value={rate.extra_bed_charge} onChange={(e) => updateRate(idx, 'extra_bed_charge', e.target.value)} />
                  <Input label="Child+Bed ₹" type="number" placeholder="800" value={rate.child_with_bed_rate} onChange={(e) => updateRate(idx, 'child_with_bed_rate', e.target.value)} />
                  <Input label="Child NoBed ₹" type="number" placeholder="400" value={rate.child_no_bed_rate} onChange={(e) => updateRate(idx, 'child_no_bed_rate', e.target.value)} />
                </div>
              </div>
            ))}
          </div>

          <Button onClick={handleSave} loading={saving} size="lg" className="w-full">
            Save All Rate Cards
          </Button>
        </>
      )}
    </div>
  );
}
EOF

# ── Inventory Page ──
cat > src/pages/hotel/InventoryPage.jsx << 'EOF'
import { useState, useEffect } from 'react';
import { getMyHotel } from '../../api/hotels';
import { getRoomTypes } from '../../api/roomTypes';
import { setInventory } from '../../api/inventory';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Select from '../../components/Select';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Calendar, Check } from 'lucide-react';
import toast from 'react-hot-toast';

export default function InventoryPage() {
  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ room_type_id: '', start_date: '', end_date: '', available_rooms: '' });

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const h = await getMyHotel();
      const rt = await getRoomTypes(h.data.id);
      setRoomTypes(rt.data);
      if (rt.data.length > 0) setForm(f => ({ ...f, room_type_id: rt.data[0].id }));
    } catch (err) {
      toast.error('Failed to load');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await setInventory({
        room_type_id: form.room_type_id,
        start_date: form.start_date,
        end_date: form.end_date,
        available_rooms: Number(form.available_rooms),
      });
      toast.success(`Inventory set for ${res.data.count} dates!`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to set inventory');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner size="lg" />;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Inventory Management</h1>
        <p className="text-sm text-[var(--text-secondary)]">Set room availability by date range</p>
      </div>

      <Card title="Set Availability" subtitle="Choose a room type and date range">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Select label="Room Type" value={form.room_type_id} onChange={(e) => setForm({...form, room_type_id: e.target.value})} required>
            {roomTypes.map(rt => <option key={rt.id} value={rt.id}>{rt.name} ({rt.total_rooms} total rooms)</option>)}
          </Select>

          <div className="grid grid-cols-2 gap-4">
            <Input label="Start Date" type="date" value={form.start_date} onChange={(e) => setForm({...form, start_date: e.target.value})} required />
            <Input label="End Date" type="date" value={form.end_date} onChange={(e) => setForm({...form, end_date: e.target.value})} required />
          </div>

          <Input label="Available Rooms" type="number" placeholder="10" value={form.available_rooms}
            onChange={(e) => setForm({...form, available_rooms: e.target.value})} required />

          <Button type="submit" loading={saving} size="lg" className="w-full">
            <Calendar size={18} className="mr-2" /> Set Inventory
          </Button>
        </form>
      </Card>
    </div>
  );
}
EOF

# ── Bookings Page ──
cat > src/pages/hotel/BookingsPage.jsx << 'EOF'
import { useState, useEffect } from 'react';
import { getHotelBookings, confirmBooking, cancelBooking, checkIn, checkOut } from '../../api/bookings';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';
import { ClipboardList, Check, X, LogIn, LogOut } from 'lucide-react';
import toast from 'react-hot-toast';

export default function BookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [confirmModal, setConfirmModal] = useState(null);
  const [spotRate, setSpotRate] = useState('');
  const [discountReason, setDiscountReason] = useState('');
  const [hotelNotes, setHotelNotes] = useState('');

  useEffect(() => { loadBookings(); }, [filter]);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const res = await getHotelBookings(filter || undefined);
      setBookings(res.data);
    } catch (err) {
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async () => {
    try {
      const data = { hotel_notes: hotelNotes || undefined };
      if (spotRate) {
        data.adjusted_rate_per_night = Number(spotRate);
        data.discount_reason = discountReason || 'Spot discount';
      }
      await confirmBooking(confirmModal.id, data);
      toast.success('Booking confirmed!');
      setConfirmModal(null);
      setSpotRate('');
      setDiscountReason('');
      setHotelNotes('');
      loadBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to confirm');
    }
  };

  const handleCancel = async (id) => {
    const reason = prompt('Cancellation reason:');
    if (!reason) return;
    try {
      await cancelBooking(id, { reason });
      toast.success('Booking cancelled');
      loadBookings();
    } catch (err) {
      toast.error('Failed to cancel');
    }
  };

  const handleCheckIn = async (id) => {
    try {
      await checkIn(id);
      toast.success('Guest checked in!');
      loadBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Check-in failed');
    }
  };

  const handleCheckOut = async (id) => {
    try {
      await checkOut(id);
      toast.success('Guest checked out!');
      loadBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Check-out failed');
    }
  };

  const filters = ['', 'pending', 'confirmed', 'held', 'completed', 'cancelled'];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Bookings</h1>
          <p className="text-sm text-[var(--text-secondary)]">Manage incoming bookings</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {filters.map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              filter === f ? 'bg-[var(--primary)] text-white' : 'bg-white border border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-alt)]'
            }`}>
            {f || 'All'}
          </button>
        ))}
      </div>

      {loading ? <LoadingSpinner /> : bookings.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No bookings" description="No bookings found for this filter." />
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => (
            <div key={b.id} className="bg-white rounded-xl border border-[var(--border)] p-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold">{b.booking_ref || 'N/A'}</h3>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="text-sm text-[var(--text-secondary)]">
                    {b.guest_name} • {b.rooms} room(s) • {b.check_in} → {b.check_out} ({b.nights} nights)
                  </p>
                  {b.meal_plan && (
                    <p className="text-xs text-[var(--text-secondary)] mt-1">
                      {b.meal_plan} • {b.occupancy_type} • Agent: {b.agent?.name || 'N/A'}
                    </p>
                  )}
                  <p className="text-sm font-medium mt-2">
                    Total: ₹{Number(b.final_total || b.agent_rate_total || b.total_amount || 0).toLocaleString()}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {b.status === 'pending' && (
                    <>
                      <Button size="sm" onClick={() => setConfirmModal(b)}><Check size={14} className="mr-1" /> Confirm</Button>
                      <Button size="sm" variant="danger" onClick={() => handleCancel(b.id)}><X size={14} className="mr-1" /> Reject</Button>
                    </>
                  )}
                  {b.status === 'confirmed' && !b.checked_in_at && (
                    <Button size="sm" variant="accent" onClick={() => handleCheckIn(b.id)}><LogIn size={14} className="mr-1" /> Check-in</Button>
                  )}
                  {b.status === 'confirmed' && b.checked_in_at && !b.checked_out_at && (
                    <Button size="sm" variant="secondary" onClick={() => handleCheckOut(b.id)}><LogOut size={14} className="mr-1" /> Check-out</Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Confirm with Spot Discount Modal */}
      <Modal isOpen={!!confirmModal} onClose={() => setConfirmModal(null)} title="Confirm Booking" size="md">
        {confirmModal && (
          <div className="space-y-4">
            <div className="bg-[var(--surface-alt)] rounded-lg p-4">
              <p className="text-sm font-medium">{confirmModal.guest_name}</p>
              <p className="text-xs text-[var(--text-secondary)]">
                {confirmModal.check_in} → {confirmModal.check_out} • {confirmModal.rooms} rooms • {confirmModal.nights} nights
              </p>
              <p className="text-sm font-semibold mt-2">
                Current Total: ₹{Number(confirmModal.agent_rate_total || confirmModal.final_total || 0).toLocaleString()}
              </p>
            </div>

            <Input label="Hotel Notes (optional)" placeholder="Lake facing rooms allotted, Block A" value={hotelNotes} onChange={(e) => setHotelNotes(e.target.value)} />

            <div className="border-t border-[var(--border)] pt-4">
              <p className="text-sm font-medium mb-2">Spot Discount (optional)</p>
              <p className="text-xs text-[var(--text-secondary)] mb-3">Give a one-time lower rate for this booking. Leave empty to confirm at current rate.</p>
              <div className="grid grid-cols-2 gap-3">
                <Input label="Adjusted Rate/Night ₹" type="number" placeholder="e.g. 4000" value={spotRate} onChange={(e) => setSpotRate(e.target.value)} />
                <Input label="Reason" placeholder="Bulk booking discount" value={discountReason} onChange={(e) => setDiscountReason(e.target.value)} />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="secondary" onClick={() => setConfirmModal(null)} className="flex-1">Cancel</Button>
              <Button onClick={handleConfirm} className="flex-1">Confirm Booking</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
EOF

# ── Rate Plans Page ──
cat > src/pages/hotel/RatePlansPage.jsx << 'EOF'
import { useState, useEffect } from 'react';
import { getMyRatePlans, createRatePlan, deleteRatePlan } from '../../api/ratePlans';
import { getMyHotel } from '../../api/hotels';
import { getRoomTypes } from '../../api/roomTypes';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Select from '../../components/Select';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';
import { Users, Plus, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function RatePlansPage() {
  const [plans, setPlans] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    agent_id: '', room_type_id: '', rate_type: 'discount_percent',
    discount_percent: '', flat_rate: '', valid_from: '', valid_to: '', notes: '',
  });

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [plansRes, hotelRes] = await Promise.all([getMyRatePlans(), getMyHotel()]);
      setPlans(plansRes.data);
      const rtRes = await getRoomTypes(hotelRes.data.id);
      setRoomTypes(rtRes.data);
    } catch (err) {
      toast.error('Failed to load');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createRatePlan({
        agent_id: form.agent_id,
        room_type_id: form.room_type_id || undefined,
        rate_type: form.rate_type,
        discount_percent: form.rate_type === 'discount_percent' ? Number(form.discount_percent) : undefined,
        flat_rate: form.rate_type === 'flat_rate' ? Number(form.flat_rate) : undefined,
        valid_from: form.valid_from || undefined,
        valid_to: form.valid_to || undefined,
        notes: form.notes || undefined,
      });
      toast.success('Rate plan created!');
      setShowModal(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this rate plan?')) return;
    try {
      await deleteRatePlan(id);
      toast.success('Deleted');
      loadData();
    } catch (err) { toast.error('Failed to delete'); }
  };

  if (loading) return <LoadingSpinner size="lg" />;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Agent Rate Plans</h1>
          <p className="text-sm text-[var(--text-secondary)]">Set private pricing for specific agents</p>
        </div>
        <Button onClick={() => setShowModal(true)}><Plus size={16} className="mr-1.5" /> New Rate Plan</Button>
      </div>

      {plans.length === 0 ? (
        <EmptyState icon={Users} title="No rate plans yet" description="Create private pricing for your regular agents." action={<Button onClick={() => setShowModal(true)}>Create Rate Plan</Button>} />
      ) : (
        <div className="space-y-3">
          {plans.map((p) => (
            <div key={p.id} className="bg-white rounded-xl border border-[var(--border)] p-5 flex items-center justify-between">
              <div>
                <p className="font-semibold text-sm">{p.agent?.name || p.agent_id}</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {p.room_type?.name || 'All room types'} •
                  {p.rate_type === 'discount_percent' ? ` ${p.discount_percent}% off` : ` ₹${Number(p.flat_rate).toLocaleString()} flat`}
                  {p.valid_from ? ` • ${p.valid_from} to ${p.valid_to}` : ''}
                </p>
                {p.notes && <p className="text-xs text-[var(--text-secondary)] mt-1 italic">{p.notes}</p>}
              </div>
              <button onClick={() => handleDelete(p.id)} className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Create Rate Plan" size="md">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Agent User ID" placeholder="Paste the agent's user ID" value={form.agent_id} onChange={(e) => setForm({...form, agent_id: e.target.value})} required />
          <Select label="Room Type (optional)" value={form.room_type_id} onChange={(e) => setForm({...form, room_type_id: e.target.value})}>
            <option value="">All room types</option>
            {roomTypes.map(rt => <option key={rt.id} value={rt.id}>{rt.name}</option>)}
          </Select>
          <Select label="Rate Type" value={form.rate_type} onChange={(e) => setForm({...form, rate_type: e.target.value})}>
            <option value="discount_percent">Percentage Discount</option>
            <option value="flat_rate">Flat Rate per Night</option>
          </Select>
          {form.rate_type === 'discount_percent' ? (
            <Input label="Discount %" type="number" placeholder="25" value={form.discount_percent} onChange={(e) => setForm({...form, discount_percent: e.target.value})} required />
          ) : (
            <Input label="Flat Rate ₹" type="number" placeholder="4000" value={form.flat_rate} onChange={(e) => setForm({...form, flat_rate: e.target.value})} required />
          )}
          <div className="grid grid-cols-2 gap-3">
            <Input label="Valid From" type="date" value={form.valid_from} onChange={(e) => setForm({...form, valid_from: e.target.value})} />
            <Input label="Valid To" type="date" value={form.valid_to} onChange={(e) => setForm({...form, valid_to: e.target.value})} />
          </div>
          <Input label="Notes" placeholder="Regular agent, 50+ bookings/year" value={form.notes} onChange={(e) => setForm({...form, notes: e.target.value})} />
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setShowModal(false)} className="flex-1">Cancel</Button>
            <Button type="submit" loading={saving} className="flex-1">Create</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
EOF

echo "✅ Hotel pages created"

# ══════════════════════════════════════════════
# APP ROUTER
# ══════════════════════════════════════════════
echo "🛤️  Creating router..."

cat > src/App.jsx << 'EOF'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import DashboardLayout from './layouts/DashboardLayout';
import LoginPage from './pages/auth/LoginPage';
import HotelDashboard from './pages/hotel/HotelDashboard';
import RoomTypesPage from './pages/hotel/RoomTypesPage';
import RateCardsPage from './pages/hotel/RateCardsPage';
import InventoryPage from './pages/hotel/InventoryPage';
import BookingsPage from './pages/hotel/BookingsPage';
import RatePlansPage from './pages/hotel/RatePlansPage';

function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" />;
  if (role && user.role !== role) return <Navigate to="/login" />;
  return children;
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={`/${user.role}/dashboard`} /> : <LoginPage />} />

      {/* Hotel Routes */}
      <Route path="/hotel/*" element={
        <ProtectedRoute role="hotel">
          <DashboardLayout>
            <Routes>
              <Route path="dashboard" element={<HotelDashboard />} />
              <Route path="room-types" element={<RoomTypesPage />} />
              <Route path="rate-cards" element={<RateCardsPage />} />
              <Route path="inventory" element={<InventoryPage />} />
              <Route path="bookings" element={<BookingsPage />} />
              <Route path="rate-plans" element={<RatePlansPage />} />
            </Routes>
          </DashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/" element={<Navigate to="/login" />} />
      <Route path="*" element={<Navigate to="/login" />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" toastOptions={{ duration: 3000, style: { fontSize: '14px' } }} />
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
EOF

# Clean up default files
cat > src/main.jsx << 'EOF'
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
EOF

rm -f src/App.css

echo "✅ Router configured"

# ══════════════════════════════════════════════
# DONE
# ══════════════════════════════════════════════
echo ""
echo "============================================"
echo "  ✅ HOTEL DASHBOARD SETUP COMPLETE"
echo "============================================"
echo ""
echo "To start the frontend:"
echo "  cd frontend"
echo "  npm run dev"
echo ""
echo "Opens at: http://localhost:5173"
echo "Login with: hotel@dallake.com / Hotel@123456"
echo ""
echo "Pages:"
echo "  /login              - Login"
echo "  /hotel/dashboard    - Overview + stats"
echo "  /hotel/room-types   - Create/manage room types"
echo "  /hotel/rate-cards   - Set EP/CP/MAP/AP pricing"
echo "  /hotel/inventory    - Set availability by date range"
echo "  /hotel/bookings     - View/confirm/check-in/check-out"
echo "  /hotel/rate-plans   - Agent private pricing"
echo ""
echo "NOTE: Backend must be running on localhost:3000"
echo "      Vite proxies /api requests automatically"
echo "============================================"
