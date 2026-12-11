import { clsx } from 'clsx';
import { format, parseISO } from 'date-fns';

export const cn = (...args) => clsx(...args);

export const formatINR = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

/** "2026-12-14" -> "Mon, 14 Dec 2026" (date strings are IST calendar dates) */
export const formatDate = (date, pattern = 'EEE, d MMM yyyy') => (date ? format(parseISO(date), pattern) : '');

/** "14:30" -> "2:30 PM" */
export const formatTime = (hhmm) => {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

/** Adds n days to a "YYYY-MM-DD" string without timezone surprises. */
export const addDays = (date, n) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Today's date in India (the platform's timezone), as "YYYY-MM-DD". */
export const todayIST = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10);

const toMinutes = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
const fromMinutes = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;

/** Same algorithm as the server's generateDaySlots, used for the availability preview. */
export function generateSlots(ranges, slotMinutes) {
  const seen = new Set();
  const slots = [];
  for (const { start, end } of ranges) {
    if (!start || !end) continue;
    for (let t = toMinutes(start); t + slotMinutes <= toMinutes(end); t += slotMinutes) {
      const s = fromMinutes(t);
      if (!seen.has(s)) {
        seen.add(s);
        slots.push(s);
      }
    }
  }
  return slots.sort();
}

export const isEndAfterStart = (start, end) => toMinutes(end) > toMinutes(start);

export const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
