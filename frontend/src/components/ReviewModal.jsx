import { useState } from 'react';
import { submitReview } from '../api/reviews';
import { Star, AlertTriangle, CheckCircle2, MessageSquare, X } from 'lucide-react';
import toast from 'react-hot-toast';

const RATING_CATEGORIES = [
  { key: 'rating_overall', label: 'Overall Experience' },
  { key: 'rating_cleanliness', label: 'Cleanliness' },
  { key: 'rating_service', label: 'Service Quality' },
  { key: 'rating_amenity_accuracy', label: 'Amenity Accuracy', hint: 'Did the hotel actually have what they claimed?' },
  { key: 'rating_value', label: 'Value for Money' },
  { key: 'rating_location', label: 'Location' },
];

function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(i => (
        <button key={i} type="button"
          onMouseEnter={() => setHover(i)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(i)}
          className="p-0.5 transition-transform hover:scale-110"
        >
          <Star size={22}
            fill={(hover || value) >= i ? '#d9a22c' : 'none'}
            color={(hover || value) >= i ? '#d9a22c' : '#e2d8c8'}
          />
        </button>
      ))}
      {value > 0 && <span className="text-sm font-semibold text-amber-700 ml-2">{value}/5</span>}
    </div>
  );
}

export default function ReviewModal({ booking, onClose, onSubmitted }) {
  const [ratings, setRatings] = useState({
    rating_overall: 0,
    rating_cleanliness: 0,
    rating_service: 0,
    rating_amenity_accuracy: 0,
    rating_value: 0,
    rating_location: 0,
  });
  const [comments, setComments] = useState('');
  const [missingAmenities, setMissingAmenities] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    // Validate all ratings filled
    const unfilled = RATING_CATEGORIES.filter(c => !ratings[c.key]);
    if (unfilled.length > 0) {
      toast.error(`Please rate: ${unfilled.map(c => c.label).join(', ')}`);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        booking_id: booking.id,
        ...ratings,
        comments: comments.trim() || undefined,
        missing_amenities: missingAmenities.trim()
          ? missingAmenities.split(',').map(a => a.trim()).filter(Boolean)
          : undefined,
      };
      await submitReview(payload);
      toast.success('Review submitted! Thank you for your feedback.');
      if (onSubmitted) onSubmitted();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const avgRating = (() => {
    const vals = Object.values(ratings).filter(v => v > 0);
    if (vals.length === 0) return 0;
    return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1);
  })();

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[1000] p-4">
      <div className="bg-white rounded-2xl w-[540px] max-w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#071526] to-[#16365c] px-6 py-5 rounded-t-2xl relative">
          <button onClick={onClose} className="absolute top-4 right-4 text-white/50 hover:text-white">
            <X size={20} />
          </button>
          <h3 className="text-white font-bold text-lg">Rate Your Stay</h3>
          <p className="text-white/50 text-sm mt-1">
            {booking.hotel?.hotel_name || 'Hotel'} · {booking.room_type?.name || 'Room'}
          </p>
          {avgRating > 0 && (
            <div className="mt-2 flex items-center gap-2">
              <Star size={18} fill="#d9a22c" color="#d9a22c" />
              <span className="text-white font-bold text-lg">{avgRating}</span>
              <span className="text-white/40 text-sm">average</span>
            </div>
          )}
        </div>

        <div className="p-6 space-y-5">
          {/* Ratings */}
          {RATING_CATEGORIES.map(cat => (
            <div key={cat.key}>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-medium text-gray-900">
                  {cat.label}
                  {cat.key === 'rating_amenity_accuracy' && (
                    <span className="ml-1.5 text-xs text-red-500 font-semibold">Important</span>
                  )}
                </label>
              </div>
              {cat.hint && <p className="text-xs text-gray-500 mb-1.5">{cat.hint}</p>}
              <StarInput
                value={ratings[cat.key]}
                onChange={v => setRatings(r => ({ ...r, [cat.key]: v }))}
              />
            </div>
          ))}

          {/* Low amenity accuracy warning */}
          {ratings.rating_amenity_accuracy > 0 && ratings.rating_amenity_accuracy <= 2 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex gap-2">
              <AlertTriangle size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-amber-800">Low amenity accuracy detected</p>
                <p className="text-xs text-amber-700 mt-0.5">
                  Please list the claimed amenities that were missing. This helps us maintain platform quality.
                </p>
              </div>
            </div>
          )}

          {/* Missing amenities */}
          <div>
            <label className="text-sm font-medium text-gray-900 mb-1.5 block">
              Missing Amenities <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <input
              type="text"
              value={missingAmenities}
              onChange={e => setMissingAmenities(e.target.value)}
              placeholder="e.g. Swimming Pool, Gym, Room Service"
              className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-[11px] text-gray-400 mt-1">Comma-separated list of amenities the hotel claimed but didn't have</p>
          </div>

          {/* Comments */}
          <div>
            <label className="text-sm font-medium text-gray-900 mb-1.5 block">
              Comments <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <textarea
              value={comments}
              onChange={e => setComments(e.target.value)}
              placeholder="Share your experience with this hotel..."
              rows={3}
              className="w-full px-4 py-2.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button onClick={onClose}
              className="flex-1 py-2.5 bg-gray-100 text-gray-700 rounded-lg font-medium text-sm hover:bg-gray-200 transition-colors">
              Cancel
            </button>
            <button onClick={handleSubmit} disabled={submitting}
              className="flex-1 py-2.5 bg-[#16365c] text-white rounded-lg font-semibold text-sm hover:bg-[#16365c] transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
              {submitting ? 'Submitting...' : (
                <><CheckCircle2 size={16} /> Submit Review</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
