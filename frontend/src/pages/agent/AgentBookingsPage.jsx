import { useState, useEffect } from 'react';
import { getAgentBookings, confirmBookingByAgent, releaseHold, cancelBooking } from '../../api/agentBookings';
import { getMyReviews } from '../../api/reviews';
import StatusBadge from '../../components/StatusBadge';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import ReviewModal from '../../components/ReviewModal';
import platform from '../../config/platform';
import {
  ClipboardList, CheckCircle2, XCircle, Clock,
  MapPin, Calendar, Eye, Star,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/PageHeader';
import Segmented from '../../components/Segmented';

export default function AgentBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [detailBooking, setDetailBooking] = useState(null);
  const [reviewBooking, setReviewBooking] = useState(null);
  // Set of booking IDs that already have a review submitted
  const [reviewedBookingIds, setReviewedBookingIds] = useState(new Set());

  useEffect(() => { loadData(); }, [filter]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [bookingsRes, reviewsRes] = await Promise.all([
        getAgentBookings(filter || undefined),
        getMyReviews().catch(() => ({ data: [] })), // non-critical, fail silently
      ]);
      setBookings(bookingsRes.data);
      // Build set of already-reviewed booking IDs
      const reviewed = new Set(
        (reviewsRes.data || []).map(r => r.booking_id).filter(Boolean)
      );
      setReviewedBookingIds(reviewed);
    } catch (err) {
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (id) => {
    try {
      await confirmBookingByAgent(id);
      toast.success('Booking confirmed! Sent to hotel for approval.');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to confirm');
    }
  };

  const handleRelease = async (id) => {
    if (!confirm('Release this hold? The inventory will be freed.')) return;
    try {
      await releaseHold(id);
      toast.success('Hold released');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to release');
    }
  };

  const handleCancel = async (id) => {
    const reason = prompt('Cancellation reason');
    if (!reason) return;
    try {
      await cancelBooking(id, { reason });
      toast.success('Booking cancelled');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel');
    }
  };

  const filters = ['', 'held', 'pending', 'confirmed', 'completed', 'cancelled'];
  const filterLabels = {
    '': 'All', held: 'Held', pending: 'Pending',
    confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled',
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Your agency"
        title="My Bookings"
        description="Track and manage all your bookings"
      />

      {/* Filters */}
      <div className="overflow-x-auto pb-1">
        <Segmented
          ariaLabel="Filter bookings by status"
          value={filter}
          onChange={setFilter}
          options={filters.map((f) => ({ value: f, label: f === '' ? `${filterLabels[f]} (${bookings.length})` : filterLabels[f] }))}
        />
      </div>

      {loading ? <LoadingSpinner size="lg" /> : bookings.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No bookings found"
          description={filter ? `No ${filter} bookings.` : 'Start by searching for hotels and creating your first booking.'}
        />
      ) : (
        <div className="space-y-3">
          {bookings.map(b => {
            const isReviewed = reviewedBookingIds.has(b.id);
            const canReview = b.status === 'completed' && !isReviewed;

            return (
              <div key={b.id} className="card p-5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  {/* Left info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-3 mb-2">
                      <StatusBadge status={b.status} />
                      <span className="text-xs text-[var(--text-secondary)] font-mono">{b.booking_ref}</span>
                      {/* Already reviewed badge */}
                      {isReviewed && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                          <Star size={9} /> Reviewed
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-semibold text-[var(--text)] mb-1">{b.guest_name}</h3>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                      <span className="flex items-center gap-1">
                        <MapPin size={12} /> {b.hotel?.hotel_name || 'Hotel'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar size={12} />
                        {platform.formatDateShort(b.check_in)} → {platform.formatDateShort(b.check_out)}
                      </span>
                      <span>{b.nights}N · {b.rooms}R</span>
                      {b.room_type?.name && <span>{b.room_type.name}</span>}
                    </div>

                    {b.special_requests && (
                      <p className="text-xs text-[var(--text-secondary)] mt-2 italic line-clamp-1">
                        "{b.special_requests}"
                      </p>
                    )}
                  </div>

                  {/* Right — price + actions */}
                  <div className="flex flex-row sm:flex-col items-center sm:items-end gap-3">
                    <div className="text-right">
                      <p className="text-lg font-bold text-[var(--text)]">
                        {platform.formatCurrency(b.final_total || b.agent_rate_total || b.standard_total)}
                      </p>
                      {b.has_special_rate && (
                        <p className="text-[11px] text-emerald-600 font-medium">Special rate applied</p>
                      )}
                      {b.has_spot_discount && (
                        <p className="text-[11px] text-[var(--accent)] font-medium">Hotel discount applied</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap justify-end">
                      {/* Held actions */}
                      {b.status === 'held' && (
                        <>
                          <Button size="sm" onClick={() => handleConfirm(b.id)}>
                            <CheckCircle2 size={14} className="mr-1" /> Confirm
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => handleRelease(b.id)}>
                            <XCircle size={14} className="mr-1" /> Release
                          </Button>
                        </>
                      )}
                      {(b.status === 'pending' || b.status === 'confirmed') && (
                        <Button size="sm" variant="ghost" onClick={() => handleCancel(b.id)}>
                          <XCircle size={14} className="mr-1" /> Cancel
                        </Button>
                      )}

                      {/* Write Review — only on completed, not yet reviewed */}
                      {canReview && (
                        <button
                          onClick={() => setReviewBooking(b)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                          style={{ background: 'var(--accent-muted)', color: 'var(--accent)' }}
                          onMouseEnter={e => e.currentTarget.style.background = '#f5edd9'}
                          onMouseLeave={e => e.currentTarget.style.background = 'var(--accent-muted)'}
                        >
                          <Star size={13} />
                          Write Review
                        </button>
                      )}

                      {/* View details */}
                      <button
                        onClick={() => setDetailBooking(b)}
                        className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-alt)] transition-colors"
                        title="View details"
                      >
                        <Eye size={16} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Hold timer warning */}
                {b.status === 'held' && b.hold_expires_at && (
                  <div className="mt-3 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 flex items-center gap-2">
                    <Clock size={14} className="text-amber-600 flex-shrink-0" />
                    <p className="text-xs text-amber-800">
                      Hold expires at {new Date(b.hold_expires_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} — confirm before it expires
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      <Modal isOpen={!!detailBooking} onClose={() => setDetailBooking(null)} title="Booking Details" size="lg">
        {detailBooking && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {[
                ['Booking Ref', detailBooking.booking_ref],
                ['Status', detailBooking.status],
                ['Hotel', detailBooking.hotel?.hotel_name],
                ['Room Type', detailBooking.room_type?.name],
                ['Check-in', platform.formatDate(detailBooking.check_in)],
                ['Check-out', platform.formatDate(detailBooking.check_out)],
                ['Nights', detailBooking.nights],
                ['Rooms', detailBooking.rooms],
                ['Guest', detailBooking.guest_name],
                ['Phone', detailBooking.guest_phone],
                ['Meal Plan', detailBooking.meal_plan],
                ['Occupancy', detailBooking.occupancy_type],
              ].map(([label, value]) => (
                <div key={label}>
                  <p className="text-xs text-[var(--text-secondary)]">{label}</p>
                  <p className="text-sm font-medium text-[var(--text)] capitalize">{value || '—'}</p>
                </div>
              ))}
            </div>

            <div className="border-t border-[var(--border)] pt-4">
              <h4 className="text-sm font-semibold text-[var(--text)] mb-3">Pricing Breakdown</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Standard Total</span>
                  <span>{platform.formatCurrency(detailBooking.standard_total)}</span>
                </div>
                {detailBooking.has_special_rate && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Agent Rate Total</span>
                    <span>{platform.formatCurrency(detailBooking.agent_rate_total)}</span>
                  </div>
                )}
                {detailBooking.has_spot_discount && (
                  <div className="flex justify-between text-[var(--accent)]">
                    <span>Final (Hotel Discount)</span>
                    <span>{platform.formatCurrency(detailBooking.final_total)}</span>
                  </div>
                )}
                <div className="flex justify-between font-semibold border-t border-[var(--border)] pt-2">
                  <span>You Pay</span>
                  <span className="text-lg">
                    {platform.formatCurrency(detailBooking.final_total || detailBooking.agent_rate_total)}
                  </span>
                </div>
              </div>
            </div>

            {detailBooking.hotel_notes && (
              <div className="bg-[var(--surface-alt)] rounded-lg p-3">
                <p className="text-xs font-medium text-[var(--text-secondary)] mb-1">Hotel Notes</p>
                <p className="text-sm text-[var(--text)]">{detailBooking.hotel_notes}</p>
              </div>
            )}

            {detailBooking.special_requests && (
              <div className="bg-[var(--surface-alt)] rounded-lg p-3">
                <p className="text-xs font-medium text-[var(--text-secondary)] mb-1">Special Requests</p>
                <p className="text-sm text-[var(--text)]">{detailBooking.special_requests}</p>
              </div>
            )}

            {/* Write Review from detail modal too */}
            {detailBooking.status === 'completed' && !reviewedBookingIds.has(detailBooking.id) && (
              <button
                onClick={() => { setDetailBooking(null); setReviewBooking(detailBooking); }}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg font-semibold text-sm transition-colors"
                style={{ background: 'var(--accent-muted)', color: 'var(--accent)' }}
              >
                <Star size={15} />
                Write a Review for this Stay
              </button>
            )}
          </div>
        )}
      </Modal>

      {/* Review Modal */}
      {reviewBooking && (
        <ReviewModal
          booking={reviewBooking}
          onClose={() => setReviewBooking(null)}
          onSubmitted={() => {
            setReviewBooking(null);
            loadData(); // refresh so "Reviewed" badge appears
          }}
        />
      )}
    </div>
  );
}
