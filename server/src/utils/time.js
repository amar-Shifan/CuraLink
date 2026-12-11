import { IST_OFFSET_MINUTES } from '../config/constants.js';

// All scheduling happens in Asia/Kolkata (fixed UTC+05:30, no DST), so we can do plain
// offset arithmetic instead of pulling in a timezone library.

const pad = (n) => String(n).padStart(2, '0');

/** "HH:mm" -> minutes since midnight */
export const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** minutes since midnight -> "HH:mm" */
export const fromMinutes = (mins) => `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`;

/** Current date and time in IST as { date: "YYYY-MM-DD", time: "HH:mm" } */
export const nowIST = (now = new Date()) => {
  const shifted = new Date(now.getTime() + IST_OFFSET_MINUTES * 60_000);
  const iso = shifted.toISOString();
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
};

/** Converts an IST date + time to an absolute JS Date */
export const istToDate = (date, time = '00:00') => new Date(`${date}T${time}:00+05:30`);

/** Adds n days to a "YYYY-MM-DD" string */
export const addDays = (date, n) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Day of week (0 = Sunday) for a "YYYY-MM-DD" string */
export const dayOfWeek = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();

/** True when the string is a real calendar date in YYYY-MM-DD form */
export const isValidDate = (date) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(`${date}T00:00:00Z`)) &&
  new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date;
