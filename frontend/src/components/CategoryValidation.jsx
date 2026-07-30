import { AMENITY_CATEGORIES, CATEGORY_REQUIREMENTS, getCategoryLabel, getNextHraccLevel } from '../config/hotelConfig';
import { CheckCircle2, Info, ChevronDown, ChevronRight, Trophy } from 'lucide-react';
import { useState } from 'react';

/**
 * Shows what the hotel needs to reach the NEXT level above their current score.
 * currentCategory: score-based current level (e.g. 'two_star')
 * targetCategory:  next level up (e.g. 'three_star') — pre-computed by parent
 */
export default function CategoryValidation({ currentCategory, targetCategory, amenitiesStructured, totalRooms }) {
  const [expanded, setExpanded] = useState(true);

  // At maximum level — nothing to suggest
  if (!targetCategory) {
    return (
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3">
        <Trophy size={18} className="text-emerald-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-emerald-800">
            Maximum classification achieved!
          </p>
          <p className="text-xs text-emerald-600 mt-0.5">
            Your amenity profile meets 5 Star Deluxe standards.
          </p>
        </div>
      </div>
    );
  }

  const targetLabel = getCategoryLabel(targetCategory);

  // Resolve heritage/boutique aliases
  let reqs = CATEGORY_REQUIREMENTS[targetCategory];
  if (typeof reqs === 'string') reqs = CATEGORY_REQUIREMENTS[reqs];
  if (!reqs) return null;

  const amenities = amenitiesStructured || {};

  // Find missing required amenities for the target level
  const missingRequired = [];
  for (const [catId, requiredIds] of Object.entries(reqs.required || {})) {
    const selected = amenities[catId] || [];
    for (const id of requiredIds) {
      if (!selected.includes(id)) {
        const amenityCat = AMENITY_CATEGORIES.find(c => c.id === catId);
        const amenityItem = amenityCat?.items.find(i => i.id === id);
        missingRequired.push({
          category: catId,
          id,
          label: amenityItem?.label || id,
        });
      }
    }
  }

  // Find missing recommended amenities for the target level
  const missingRecommended = [];
  for (const [catId, recommendedIds] of Object.entries(reqs.recommended || {})) {
    const selected = amenities[catId] || [];
    for (const id of recommendedIds) {
      if (!selected.includes(id)) {
        const amenityCat = AMENITY_CATEGORIES.find(c => c.id === catId);
        const amenityItem = amenityCat?.items.find(i => i.id === id);
        missingRecommended.push({
          category: catId,
          id,
          label: amenityItem?.label || id,
        });
      }
    }
  }

  // Calculate how close they are to the target
  let totalRequired = 0;
  let metRequired = 0;
  for (const [catId, requiredIds] of Object.entries(reqs.required || {})) {
    const selected = amenities[catId] || [];
    for (const id of requiredIds) {
      totalRequired++;
      if (selected.includes(id)) metRequired++;
    }
  }
  const percentage = totalRequired > 0 ? Math.round((metRequired / totalRequired) * 100) : 100;

  // Room count warning
  const roomWarning = reqs.min_rooms && totalRooms && Number(totalRooms) < reqs.min_rooms
    ? `Requires minimum ${reqs.min_rooms} rooms (you have ${totalRooms})`
    : null;

  // All amenities already met — just show "ready to level up"
  if (missingRequired.length === 0 && !roomWarning) {
    return (
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-start gap-3">
        <CheckCircle2 size={18} className="text-emerald-600 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-emerald-800">
  As per HRACC guidelines, you qualify for {targetLabel}
</p>
<p className="text-xs text-emerald-600 mt-0.5">
  All required amenities are met. {missingRecommended.length > 0
    ? `Add ${missingRecommended.length} optional amenities to strengthen your ${targetLabel} profile.`
    : 'Your profile fully meets this classification.'}
</p>
        </div>
      </div>
    );
  }

  return (
    <div className="border rounded-xl overflow-hidden bg-blue-50 border-blue-200">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full px-4 py-3 flex items-start gap-3 text-left"
      >
        <Info size={18} className="text-blue-500 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="text-sm font-semibold text-blue-800">
            {missingRequired.length} amenities needed to qualify for {targetLabel} as per HRACC guidelines
          </p>
          <p className="text-xs mt-0.5 text-blue-600">
            {percentage}% of {targetLabel} requirements met — advisory only, does not affect your listing.
            {roomWarning && <span className="text-amber-600 font-medium"> {roomWarning}.</span>}
          </p>
        </div>
        {expanded
          ? <ChevronDown size={16} className="text-blue-400 mt-1 flex-shrink-0" />
          : <ChevronRight size={16} className="text-blue-400 mt-1 flex-shrink-0" />
        }
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3">
          {missingRequired.length > 0 && (
            <div>
              <p className="text-xs font-bold text-blue-700 uppercase tracking-wider mb-2">
                Suggested for {targetLabel} HRACC compliance
              </p>
              <div className="flex flex-wrap gap-1.5">
                {missingRequired.map((item, i) => (
                  <span key={i} className="text-xs bg-blue-100 text-blue-700 px-2.5 py-1 rounded-full font-medium">
                    {item.label}
                  </span>
                ))}
              </div>
            </div>
          )}

          {missingRecommended.length > 0 && (
            <div>
              <p className="text-xs font-bold text-blue-700 uppercase tracking-wider mb-2">
                Nice to have
              </p>
              <div className="flex flex-wrap gap-1.5">
                {missingRecommended.map((item, i) => (
                  <span key={i} className="text-xs bg-blue-50 text-blue-600 px-2.5 py-1 rounded-full font-medium border border-blue-200">
                    {item.label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}