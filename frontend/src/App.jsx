import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import platform from './config/platform';
import DashboardLayout from './layouts/DashboardLayout';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import HotelDashboard from './pages/hotel/HotelDashboard';
import RoomTypesPage from './pages/hotel/RoomTypesPage';
import RateCardsPage from './pages/hotel/RateCardsPage';
import InventoryPage from './pages/hotel/InventoryPage';
import BookingsPage from './pages/hotel/BookingsPage';
import RatePlansPage from './pages/hotel/RatePlansPage';
import ReportsPage from './pages/hotel/ReportsPage';
import HotelProfilePage from './pages/hotel/HotelProfilePage';

import AgentDashboardLayout from './layouts/AgentDashboardLayout';
import AgentDashboard from './pages/agent/AgentDashboard';
import SearchPage from './pages/agent/SearchPage';
import BookingCreatePage from './pages/agent/BookingCreatePage';
import AgentBookingsPage from './pages/agent/AgentBookingsPage';
import AgentProfilePage from './pages/agent/AgentProfilePage';

import AdminDashboardLayout from './layouts/AdminDashboardLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminAgents from './pages/admin/AdminAgents';
import AdminHotels from './pages/admin/AdminHotels';


import {
  Shield, Clock, CheckCircle2, XCircle, LogOut, Mountain
} from 'lucide-react';

// ── Pending Approval Screen ──
function PendingApprovalScreen() {
  const { user, logout } = useAuth();

  const isRejected = user?.verification_status === 'rejected';

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--surface)] px-6">
      <div className="max-w-md w-full text-center">
        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="h-10 w-10 bg-[var(--primary)] rounded-lg flex items-center justify-center">
            <Mountain size={22} className="text-white" />
          </div>
          <div className="text-left">
            <h1 className="text-lg font-bold text-[var(--text)]">{platform.name}</h1>
            <p className="text-xs text-[var(--text-secondary)]">{platform.tagline}</p>
          </div>
        </div>

        {/* Status Icon */}
        <div className={`h-16 w-16 rounded-2xl flex items-center justify-center mx-auto mb-6 ${
          isRejected ? 'bg-red-100' : 'bg-amber-100'
        }`}>
          {isRejected
            ? <XCircle size={32} className="text-red-600" />
            : <Clock size={32} className="text-amber-600" />
          }
        </div>

        {/* Title */}
        <h2 className="text-2xl font-bold text-[var(--text)] mb-2">
          {isRejected ? 'Account Not Approved' : 'Account Pending Approval'}
        </h2>

        {/* User info */}
        <div className="bg-white rounded-xl border border-[var(--border)] p-4 mb-6 text-left">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-[var(--primary-dark)] to-[var(--primary)] flex items-center justify-center text-white font-bold">
              {user?.name?.[0]?.toUpperCase() || '?'}
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--text)]">{user?.name}</p>
              <p className="text-xs text-[var(--text-secondary)]">{user?.email}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-[var(--surface-alt)] rounded-lg px-3 py-2">
              <span className="text-[var(--text-secondary)]">Role: </span>
              <span className="font-medium text-[var(--text)] capitalize">{user?.role}</span>
            </div>
            <div className="bg-[var(--surface-alt)] rounded-lg px-3 py-2">
              <span className="text-[var(--text-secondary)]">Status: </span>
              <span className={`font-medium ${isRejected ? 'text-red-600' : 'text-amber-600'}`}>
                {isRejected ? 'Rejected' : 'Pending'}
              </span>
            </div>
            {user?.company_name && (
              <div className="col-span-2 bg-[var(--surface-alt)] rounded-lg px-3 py-2">
                <span className="text-[var(--text-secondary)]">Company: </span>
                <span className="font-medium text-[var(--text)]">{user.company_name}</span>
              </div>
            )}
          </div>
        </div>

        {/* Message */}
        {isRejected ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6 text-left">
            <div className="flex items-start gap-2">
              <XCircle size={16} className="text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-red-900">Verification Unsuccessful</p>
                <p className="text-xs text-red-700 mt-0.5">
                  Your account verification was not approved. Please contact the platform admin for more details or to resubmit your application.
                </p>
                {user?.verification_notes && (
                  <p className="text-xs text-red-800 mt-2 bg-red-100 rounded px-2 py-1">
                    Reason: {user.verification_notes}
                  </p>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6 text-left">
            <div className="flex items-start gap-2">
              <Shield size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-amber-900">Verification In Progress</p>
                <p className="text-xs text-amber-700 mt-0.5">
                  Your account is being reviewed by the platform admin team. This typically takes 24-48 hours.
                  You'll receive a notification once your account is approved.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="space-y-3">
          <button
            onClick={() => { window.location.reload(); }}
            className="w-full py-2.5 bg-[var(--primary)] text-white rounded-lg font-medium text-sm hover:bg-[var(--primary-light)] transition-colors flex items-center justify-center gap-2"
          >
            <CheckCircle2 size={16} /> Check Again
          </button>
          <button
            onClick={() => { logout(); window.location.href = '/login'; }}
            className="w-full py-2.5 bg-white border border-[var(--border)] text-[var(--text)] rounded-lg font-medium text-sm hover:bg-[var(--surface-alt)] transition-colors flex items-center justify-center gap-2"
          >
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}

function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" />;
  if (role && user.role !== role) return <Navigate to="/login" />;

  // Admin bypasses approval check
  if (user.role !== 'admin' && user.verification_status !== 'approved') {
    return <PendingApprovalScreen />;
  }

  return children;
}

function LoginRedirect() {
  const { user } = useAuth();
  if (!user) return <LoginPage />;
  return <Navigate to={platform[user.role]?.dashboardHome || '/login'} />;
}

function AppRoutes() {
  return (
    <Routes>
      {/* ── Login routes ── */}
      <Route path="/login" element={<LoginRedirect />} />
      <Route path="/hotel/login" element={<LoginRedirect />} />
      <Route path="/agent/login" element={<LoginRedirect />} />

      {/* ── Register routes ── */}
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/hotel/register" element={<RegisterPage />} />
      <Route path="/agent/register" element={<RegisterPage />} />

      {/* ── Hotel Routes ── */}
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
              <Route path="reports" element={<ReportsPage />} />
              <Route path="profile" element={<HotelProfilePage />} />
            </Routes>
          </DashboardLayout>
        </ProtectedRoute>
      } />

      {/* ── Agent Routes ── */}
      <Route path="/agent/*" element={
        <ProtectedRoute role="agent">
          <AgentDashboardLayout>
            <Routes>
              <Route path="dashboard" element={<AgentDashboard />} />
              <Route path="search" element={<SearchPage />} />
              <Route path="book" element={<BookingCreatePage />} />
              <Route path="bookings" element={<AgentBookingsPage />} />
              <Route path="profile" element={<AgentProfilePage />} />
            </Routes>
          </AgentDashboardLayout>
        </ProtectedRoute>
      } />

      {/* ── Admin Routes ── */}
      <Route path="/admin/*" element={
        <ProtectedRoute role="admin">
          <AdminDashboardLayout>
            <Routes>
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="agents" element={<AdminAgents />} />
              <Route path="hotels" element={<AdminHotels />} />
            </Routes>
          </AdminDashboardLayout>
        </ProtectedRoute>
      } />

      {/* ── Fallback ── */}
      <Route path="/" element={<Navigate to="/login" />} />
      <Route path="*" element={<Navigate to="/login" />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: { fontSize: '14px' },
          }}
        />
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
