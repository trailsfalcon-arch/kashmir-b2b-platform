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
