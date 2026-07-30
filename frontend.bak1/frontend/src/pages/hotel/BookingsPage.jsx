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
