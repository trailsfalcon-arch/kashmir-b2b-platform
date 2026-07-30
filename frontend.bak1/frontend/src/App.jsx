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
