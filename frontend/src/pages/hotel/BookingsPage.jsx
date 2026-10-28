import { useState, useEffect } from 'react';
import { getHotelBookings, confirmBooking, cancelBooking, checkIn, checkOut, markNoShow } from '../../api/bookings';
import { getMyAgentRatings } from '../../api/agentRatings';
import Card from '../../components/Card';
import Button from '../../components/Button';
import Input from '../../components/Input';
import Modal from '../../components/Modal';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';
import AgentRatingModal from '../../components/AgentRatingModal';
import { ClipboardList, Check, X, LogIn, LogOut, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/PageHeader';
import Segmented from '../../components/Segmented';

export default function BookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [confirmModal, setConfirmModal] = useState(null);
  const [spotRate, setSpotRate] = useState('');
  const [discountReason, setDiscountReason] = useState('');
  const [hotelNotes, setHotelNotes] = useState('');
  const [ratingBooking, setRatingBooking] = useState(null);
  // Set of booking IDs already rated by this hotel
  const [ratedBookingIds, setRatedBookingIds] = useState(new Set());

  useEffect(() => { loadData(); }, [filter]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [bookingsRes, ratingsRes] = await Promise.all([
        getHotelBookings(filter || undefined),
        getMyAgentRatings().catch(() => ({ data: [] })),
      ]);
      setBookings(bookingsRes.data);
      const rated = new Set(
        (ratingsRes.data || []).map(r => r.booking_id).filter(Boolean)
      );
      setRatedBookingIds(rated);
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
      loadData();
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
      loadData();
    } catch (err) {
      toast.error('Failed to cancel');
    }
  };

  const handleCheckIn = async (id) => {
    try {
      await checkIn(id);
      toast.success('Guest checked in!');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Check-in failed');
    }
  };

  const handleCheckOut = async (id) => {
    try {
      await checkOut(id);
      toast.success('Guest checked out!');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Check-out failed');
    }
  };

  const handleNoShow = async (id) => {
    if (!confirm('Mark this booking as no-show? Rooms stay deducted.')) return;
    try {
      await markNoShow(id);
      toast.success('Marked no-show');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const filters = ['', 'pending', 'confirmed', 'held', 'completed', 'cancelled'];

  return (
    <div>
      <PageHeader
        className="mb-6"
        eyebrow="Reservations"
        title="Bookings"
        description="Manage incoming bookings"
      />

      {/* Filters */}
      <div className="mb-6 overflow-x-auto pb-1">
        <Segmented
          ariaLabel="Filter bookings by status"
          value={filter}
          onChange={setFilter}
          options={filters.map((f) => ({ value: f, label: f ? f[0].toUpperCase() + f.slice(1) : 'All' }))}
        />
      </div>

      {loading ? <LoadingSpinner /> : bookings.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No bookings" description="No bookings found for this filter." />
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => {
            const isRated = ratedBookingIds.has(b.id);
            const canRate = b.status === 'completed' && !isRated;

            return (
              <div key={b.id} className="card p-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2 flex-wrap">
                      <h3 className="font-semibold">{b.booking_ref || 'N/A'}</h3>
                      <StatusBadge status={b.status} />
                      {/* Already rated badge */}
                      {isRated && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                          <Star size={9} /> Agent Rated
                        </span>
                      )}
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
                    {/* Pending actions */}
                    {b.status === 'pending' && (
                      <>
                        <Button size="sm" onClick={() => setConfirmModal(b)}>
                          <Check size={14} className="mr-1" /> Confirm
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => handleCancel(b.id)}>
                          <X size={14} className="mr-1" /> Reject
                        </Button>
                      </>
                    )}

                    {/* Check-in */}
                    {b.status === 'confirmed' && !b.checked_in_at && (
                      <>
                        <Button size="sm" variant="accent" onClick={() => handleCheckIn(b.id)}>
                          <LogIn size={14} className="mr-1" /> Check-in
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => handleNoShow(b.id)}>No-show</Button>
                      </>
                    )}

                    {/* Check-out */}
                    {b.status === 'confirmed' && b.checked_in_at && !b.checked_out_at && (
                      <Button size="sm" variant="secondary" onClick={() => handleCheckOut(b.id)}>
                        <LogOut size={14} className="mr-1" /> Check-out
                      </Button>
                    )}

                    {/* Rate Agent — only on completed, not yet rated */}
                    {canRate && (
                      <button
                        onClick={() => setRatingBooking(b)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                        style={{ background: 'var(--accent-muted, #fdf3e3)', color: 'var(--accent, #c8963e)' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#f5edd9'}
                        onMouseLeave={e => e.currentTarget.style.background = 'var(--accent-muted, #fdf3e3)'}
                      >
                        <Star size={13} />
                        Rate Agent
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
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

            <Input
              label="Hotel Notes (optional)"
              placeholder="Lake facing rooms allotted, Block A"
              value={hotelNotes}
              onChange={(e) => setHotelNotes(e.target.value)}
            />

            <div className="border-t border-[var(--border)] pt-4">
              <p className="text-sm font-medium mb-2">Spot Discount (optional)</p>
              <p className="text-xs text-[var(--text-secondary)] mb-3">
                Give a one-time lower rate for this booking. Leave empty to confirm at current rate.
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Adjusted Rate/Night ₹"
                  type="number"
                  placeholder="e.g. 4000"
                  value={spotRate}
                  onChange={(e) => setSpotRate(e.target.value)}
                />
                <Input
                  label="Reason"
                  placeholder="Bulk booking discount"
                  value={discountReason}
                  onChange={(e) => setDiscountReason(e.target.value)}
                />
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="secondary" onClick={() => setConfirmModal(null)} className="flex-1">Cancel</Button>
              <Button onClick={handleConfirm} className="flex-1">Confirm Booking</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Agent Rating Modal */}
      {ratingBooking && (
        <AgentRatingModal
          booking={ratingBooking}
          onClose={() => setRatingBooking(null)}
          onSubmitted={() => {
            setRatingBooking(null);
            loadData(); // refresh so "Agent Rated" badge appears
          }}
        />
      )}
    </div>
  );
}
