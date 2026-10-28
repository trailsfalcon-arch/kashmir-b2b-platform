/**
 * Calendar-date helpers that never go through UTC.
 * `new Date('YYYY-MM-DD').toISOString()` shifts the day in IST (UTC+5:30).
 */

export function toDateString(value: Date | string): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    return value.slice(0, 10);
  }
  const d = value instanceof Date ? value : new Date(value);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayString(): string {
  return toDateString(new Date());
}

export function addDays(dateStr: string, days: number): string {
  const [y, m, d] = toDateString(dateStr).split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return toDateString(dt);
}

/** Nights of a stay: check-in inclusive, check-out exclusive. */
export function eachNight(checkIn: string, checkOut: string): string[] {
  const dates: string[] = [];
  let cur = toDateString(checkIn);
  const end = toDateString(checkOut);
  while (cur < end) {
    dates.push(cur);
    cur = addDays(cur, 1);
  }
  return dates;
}

/** Inclusive calendar range (inventory set). */
export function eachDateInclusive(start: string, end: string): string[] {
  const dates: string[] = [];
  let cur = toDateString(start);
  const last = toDateString(end);
  while (cur <= last) {
    dates.push(cur);
    cur = addDays(cur, 1);
  }
  return dates;
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  return eachNight(checkIn, checkOut).length;
}

/** @deprecated use eachNight / eachDateInclusive */
export function getDateRange(startDate: Date, endDate: Date): Date[] {
  return eachNight(toDateString(startDate), toDateString(endDate)).map((s) => {
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  });
}

export function calculateNights(checkIn: Date, checkOut: Date): number {
  return nightsBetween(toDateString(checkIn), toDateString(checkOut));
}
