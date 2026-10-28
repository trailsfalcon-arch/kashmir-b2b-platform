import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import platform from './config/platform';
import LoadingSpinner from './components/LoadingSpinner';

const DashboardLayout = lazy(() => import('./layouts/DashboardLayout'));
const AgentDashboardLayout = lazy(() => import('./layouts/AgentDashboardLayout'));
const AdminDashboardLayout = lazy(() => import('./layouts/AdminDashboardLayout'));
const TransportDashboardLayout = lazy(() => import('./layouts/TransportDashboardLayout'));
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const InviteAcceptPage = lazy(() => import('./pages/auth/InviteAcceptPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'));
const HotelDashboard = lazy(() => import('./pages/hotel/HotelDashboard'));
const RoomTypesPage = lazy(() => import('./pages/hotel/RoomTypesPage'));
const RateCardsPage = lazy(() => import('./pages/hotel/RateCardsPage'));
const InventoryPage = lazy(() => import('./pages/hotel/InventoryPage'));
const BookingsPage = lazy(() => import('./pages/hotel/BookingsPage'));
const RatePlansPage = lazy(() => import('./pages/hotel/RatePlansPage'));
const ReportsPage = lazy(() => import('./pages/hotel/ReportsPage'));
const HotelProfilePage = lazy(() => import('./pages/hotel/HotelProfilePage'));
const AgentDashboard = lazy(() => import('./pages/agent/AgentDashboard'));
const SearchPage = lazy(() => import('./pages/agent/SearchPage'));
const BookingCreatePage = lazy(() => import('./pages/agent/BookingCreatePage'));
const AgentBookingsPage = lazy(() => import('./pages/agent/AgentBookingsPage'));
const AgentProfilePage = lazy(() => import('./pages/agent/AgentProfilePage'));
const TransportSearchPage = lazy(() => import('./pages/agent/TransportSearchPage'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminAgents = lazy(() => import('./pages/admin/AdminAgents'));
const AdminHotels = lazy(() => import('./pages/admin/AdminHotels'));
const AdminInvites = lazy(() => import('./pages/admin/AdminInvites'));
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'));
const AdminBookings = lazy(() => import('./pages/admin/AdminBookings'));
const TransportDashboard = lazy(() => import('./pages/transport/TransportDashboard'));
const VehiclesPage = lazy(() => import('./pages/transport/VehiclesPage'));
const RoutesPage = lazy(() => import('./pages/transport/RoutesPage'));
const JobsPage = lazy(() => import('./pages/transport/JobsPage'));


import {
  Shield, Clock, CheckCircle2, XCircle, LogOut, Mountain
} from 'lucide-react';

// ── Pending Approval Screen ──
function PendingApprovalScreen() {
  const { user, logout, refreshUser } = useAuth();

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
            onClick={() => refreshUser().catch(() => window.location.reload())}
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
  if (loading) return <div className="py-20"><LoadingSpinner size="lg" /></div>;
  if (!user) return <Navigate to="/login" />;
  if (role && user.role !== role) return <Navigate to={platform[user.role]?.dashboardHome || '/login'} />;

  if (user.role !== 'admin' && user.verification_status !== 'approved') {
    return <PendingApprovalScreen />;
  }

  return children;
}

function LoginRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="py-20"><LoadingSpinner size="lg" /></div>;
  if (!user) return <LoginPage />;
  return <Navigate to={platform[user.role]?.dashboardHome || '/login'} />;
}

function AppRoutes() {
  return (
    <Suspense fallback={<div className="py-20"><LoadingSpinner size="lg" /></div>}>
    <Routes>
      <Route path="/login" element={<LoginRedirect />} />
      <Route path="/hotel/login" element={<LoginRedirect />} />
      <Route path="/agent/login" element={<LoginRedirect />} />
      <Route path="/transport/login" element={<LoginRedirect />} />

      <Route path="/register" element={<RegisterPage />} />
      <Route path="/hotel/register" element={<RegisterPage />} />
      <Route path="/agent/register" element={<RegisterPage />} />
      <Route path="/invite/:token" element={<InviteAcceptPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

      <Route path="/hotel/*" element={
        <ProtectedRoute role="hotel">
          <DashboardLayout>
            <Routes>
              <Route index element={<Navigate to="dashboard" replace />} />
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

      <Route path="/agent/*" element={
        <ProtectedRoute role="agent">
          <AgentDashboardLayout>
            <Routes>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AgentDashboard />} />
              <Route path="search" element={<SearchPage />} />
              <Route path="transport" element={<TransportSearchPage />} />
              <Route path="book" element={<BookingCreatePage />} />
              <Route path="bookings" element={<AgentBookingsPage />} />
              <Route path="profile" element={<AgentProfilePage />} />
            </Routes>
          </AgentDashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/admin/*" element={
        <ProtectedRoute role="admin">
          <AdminDashboardLayout>
            <Routes>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="agents" element={<AdminAgents />} />
              <Route path="hotels" element={<AdminHotels />} />
              <Route path="invites" element={<AdminInvites />} />
              <Route path="bookings" element={<AdminBookings />} />
              <Route path="settings" element={<AdminSettings />} />
            </Routes>
          </AdminDashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/transport/*" element={
        <ProtectedRoute role="transporter">
          <TransportDashboardLayout>
            <Routes>
              <Route index element={<Navigate to="dashboard" replace />} />
              <Route path="dashboard" element={<TransportDashboard />} />
              <Route path="vehicles" element={<VehiclesPage />} />
              <Route path="routes" element={<RoutesPage />} />
              <Route path="jobs" element={<JobsPage />} />
            </Routes>
          </TransportDashboardLayout>
        </ProtectedRoute>
      } />

      <Route path="/" element={<Navigate to="/login" />} />
      <Route path="*" element={<Navigate to="/login" />} />
    </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          gutter={10}
          containerStyle={{ top: 18, right: 18 }}
          toastOptions={{
            duration: 3500,
            style: {
              fontFamily: 'var(--font-sans)',
              fontSize: '13.5px',
              fontWeight: 500,
              color: 'var(--text)',
              padding: '12px 14px',
              borderRadius: '14px',
              background: 'rgba(255,255,255,0.86)',
              backdropFilter: 'blur(20px) saturate(170%)',
              WebkitBackdropFilter: 'blur(20px) saturate(170%)',
              border: '1px solid rgba(255,255,255,0.8)',
              boxShadow: 'var(--shadow-xl), 0 0 0 1px rgba(10,29,55,0.05)',
              maxWidth: 420,
            },
            success: {
              iconTheme: { primary: '#2d6a4f', secondary: '#fff' },
              style: { borderLeft: '3px solid #2d6a4f' },
            },
            error: {
              iconTheme: { primary: '#b3263a', secondary: '#fff' },
              style: { borderLeft: '3px solid #b3263a' },
              duration: 5000,
            },
            loading: {
              iconTheme: { primary: '#c8963e', secondary: 'rgba(200,150,62,0.2)' },
            },
          }}
        />
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
