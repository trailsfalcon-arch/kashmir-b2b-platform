import { useState } from 'react';
import { submitAgentRating } from '../api/agentRatings';
import { Star, CheckCircle2, X, CreditCard, Users, MessageSquare, ClipboardCheck } from 'lucide-react';
import toast from 'react-hot-toast';

const RATING_CATEGORIES = [
  {
    key: 'rating_payment',
    label: 'Payment Timeliness',
    icon: CreditCard,
    hint: 'Did the agent confirm and arrange payment on time?',
  },
  {
    key: 'rating_guest_quality',
    label: 'Guest Quality',
    icon: Users,
    hint: 'Were the guests well-behaved and accurately described?',
  },
  {
    key: 'rating_communication',
    label: 'Communication',
    icon: MessageSquare,
    hint: 'Was the agent responsive, clear and professional?',
  },
  {
    key: 'rating_booking_accuracy',
    label: 'Booking Accuracy',
    icon: ClipboardCheck,
    hint: 'Were dates, rooms and requirements correct in the booking?',
  },
];

const TRUST_LABELS = {
  1: 'Poor',
  2: 'Below Average',
  3: 'Average',
  4: 'Good',
  5: 'Excellent',
};

function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map(i => (
        <button
          key={i}
          type="button"
          onMouseEnter={() => setHover(i)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(i)}
          className="p-0.5 transition-transform hover:scale-110"
        >
          <Star
            size={22}
            fill={(hover || value) >= i ? '#f59e0b' : 'none'}
            color={(hover || value) >= i ? '#f59e0b' : '#d1d5db'}
          />
        </button>
      ))}
      {value > 0 && (
        <span className="text-sm font-semibold text-amber-700 ml-2 self-center">
          {TRUST_LABELS[value]}
        </span>
      )}
    </div>
  );
}

export default function AgentRatingModal({ booking, onClose, onSubmitted }) {
  const [ratings, setRatings] = useState({
    rating_payment: 0,
    rating_guest_quality: 0,
    rating_communication: 0,
    rating_booking_accuracy: 0,
  });
  const [comments, setComments] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const avgRating = (() => {
    const vals = Object.values(ratings).filter(v => v > 0);
    if (vals.length === 0) return 0;
    return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1);
  })();

  const handleSubmit = async () => {
    const unfilled = RATING_CATEGORIES.filter(c => !ratings[c.key]);
    if (unfilled.length > 0) {
      toast.error(`Please rate: ${unfilled.map(c => c.label).join(', ')}`);
      return;
    }

    setSubmitting(true);
    try {
      await submitAgentRating({
        booking_id: booking.id,
        ...ratings,
        comments: comments.trim() || undefined,
      });
      toast.success('Agent rated successfully. This helps other hotels too!');
      if (onSubmitted) onSubmitted();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit rating');
    } finally {
      setSubmitting(false);
    }
  };

  const agentName = booking.agent?.name || booking.agent_name || 'Agent';
  const agentCompany = booking.agent?.company_name || '';

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[1000] p-4">
      <div className="bg-white rounded-2xl w-[520px] max-w-full max-h-[90vh] overflow-y-auto">

        {/* Header */}
        <div className="px-6 py-5 rounded-t-2xl relative"
          style={{ background: 'linear-gradient(135deg, var(--primary-dark, #0f2744), var(--primary, #1a3a5c))' }}>
          <button onClick={onClose} className="absolute top-4 right-4 text-white/50 hover:text-white">
            <X size={20} />
          </button>
          <h3 className="text-white font-bold text-lg">Rate This Agent</h3>
          <p className="text-white/60 text-sm mt-0.5">
            {agentName}{agentCompany ? ` · ${agentCompany}` : ''}
          </p>
          <p className="text-white/40 text-xs mt-1">
            Booking {booking.booking_ref} · {booking.hotel?.hotel_name}
          </p>
          {Number(avgRating) > 0 && (
            <div className="mt-2.5 flex items-center gap-2">
              <Star size={16} fill="#f59e0b" color="#f59e0b" />
              <span className="text-white font-bold">{avgRating}</span>
              <span className="text-white/40 text-sm">average so far</span>
            </div>
          )}
        </div>

        <div className="p-6 space-y-5">
          {/* Info banner */}
          <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-blue-50 border border-blue-100">
            <CheckCircle2 size={14} className="text-blue-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-blue-700">
              Your rating feeds into this agent's <strong>Trust Score</strong> — visible to other hotels on the platform.
              Honest ratings help build a reliable B2B ecosystem.
            </p>
          </div>

          {/* Rating categories */}
          {RATING_CATEGORIES.map(cat => {
            const Icon = cat.icon;
            return (
              <div key={cat.key}>
                <div className="flex items-center gap-2 mb-1">
                  <Icon size={14} className="text-[var(--text-secondary)]" />
                  <label className="text-sm font-semibold text-[var(--text)]">{cat.label}</label>
                </div>
                <p className="text-xs text-[var(--text-secondary)] mb-2">{cat.hint}</p>
                <StarInput
                  value={ratings[cat.key]}
                  onChange={v => setRatings(r => ({ ...r, [cat.key]: v }))}
                />
              </div>
            );
          })}

          {/* Low payment warning */}
          {ratings.rating_payment > 0 && ratings.rating_payment <= 2 && (
            <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-red-50 border border-red-100">
              <X size={14} className="text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-red-700">
                Low payment rating detected. This agent will be flagged for admin review.
                Please mention specifics in comments below.
              </p>
            </div>
          )}

          {/* Comments */}
          <div>
            <label className="text-sm font-semibold text-[var(--text)] mb-1.5 block">
              Comments <span className="text-[var(--text-secondary)] font-normal">(optional)</span>
            </label>
            <textarea
              value={comments}
              onChange={e => setComments(e.target.value)}
              placeholder="Any specific feedback about this agent — punctuality, guest briefing, communication style..."
              rows={3}
              className="w-full px-4 py-2.5 rounded-lg border border-[var(--border)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button
              onClick={onClose}
              className="flex-1 py-2.5 rounded-lg font-medium text-sm transition-colors"
              style={{ background: 'var(--surface-alt)', color: 'var(--text-secondary)' }}
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="flex-1 py-2.5 rounded-lg font-semibold text-sm transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-white"
              style={{ background: 'var(--primary)' }}
            >
              {submitting ? 'Submitting...' : (
                <><CheckCircle2 size={16} /> Submit Rating</>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
