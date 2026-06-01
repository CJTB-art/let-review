/** Returns YYYY-MM-DD for a local date (today by default) */
export function localDayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Parse a YYYY-MM-DD string → local Date */
export function parseDayKey(key) {
  const [y, m, d] = String(key || '').split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

/** Shift a dayKey by N days */
export function shiftDayKey(key, offset) {
  const d = parseDayKey(key);
  d.setDate(d.getDate() + offset);
  return localDayKey(d);
}

/** ms until next midnight */
export function msUntilMidnight(now = new Date()) {
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  return Math.max(0, next - now);
}

/** Format ms as HH:MM:SS */
export function formatCountdown(ms) {
  const s   = Math.max(0, Math.floor(ms / 1000));
  const hh  = String(Math.floor(s / 3600)).padStart(2, '0');
  const mm  = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss  = String(s % 60).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

/** Format date as "Jun 1, 2026" */
export function formatDate(date = new Date()) {
  return date.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
}

/** Long day label: "Sunday, June 1" */
export function longDayLabel(key) {
  return parseDayKey(key).toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric' });
}

/** Short month + day: "Jun 1" */
export function shortDayLabel(key) {
  return parseDayKey(key).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
}

/** Month label: "June 2026" */
export function monthLabel(key) {
  return parseDayKey(`${key}-01`).toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });
}
