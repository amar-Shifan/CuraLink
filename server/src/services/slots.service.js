import { ACTIVE_APPOINTMENT_STATUS, BOOKING_WINDOW_DAYS } from '../config/constants.js';
import { Appointment } from '../models/Appointment.js';
import { addDays, dayOfWeek, fromMinutes, istToDate, nowIST, toMinutes } from '../utils/time.js';

/**
 * Pure function: turns weekly availability into the slots of one date.
 * weekly = [{ day: 1, start: "09:00", end: "12:00" }, ...], slotMinutes = 20
 * -> [{ startTime: "09:00", endTime: "09:20" }, ...]
 * A day may have several ranges (e.g. morning and evening). Partial slots at the end
 * of a range are dropped.
 */
export function generateDaySlots(weekly = [], slotMinutes = 20, date) {
  const day = dayOfWeek(date);
  const ranges = weekly
    .filter((w) => w.day === day)
    .sort((a, b) => toMinutes(a.start) - toMinutes(b.start));

  const seen = new Set();
  const slots = [];
  for (const { start, end } of ranges) {
    for (let t = toMinutes(start); t + slotMinutes <= toMinutes(end); t += slotMinutes) {
      const startTime = fromMinutes(t);
      if (seen.has(startTime)) continue; // overlapping ranges
      seen.add(startTime);
      slots.push({ startTime, endTime: fromMinutes(t + slotMinutes) });
    }
  }
  return slots.sort((a, b) => a.startTime.localeCompare(b.startTime));
}

/** The dates patients can book: today plus the next 13 days (IST). */
export function bookingWindow(now = new Date()) {
  const today = nowIST(now).date;
  return { first: today, last: addDays(today, BOOKING_WINDOW_DAYS - 1) };
}

export function isInBookingWindow(date, now = new Date()) {
  const { first, last } = bookingWindow(now);
  return date >= first && date <= last; // YYYY-MM-DD strings compare correctly
}

/** Marks pending payments whose 10-minute hold ran out as expired (frees their slots). */
export async function expireStaleHolds(now = new Date()) {
  const res = await Appointment.updateMany(
    { status: 'pending_payment', expiresAt: { $lte: now } },
    { $set: { status: 'expired', 'payment.status': 'expired' } }
  );
  return res.modifiedCount;
}

/**
 * Available slots for a doctor on a date: generated from weekly availability, minus
 * slots already booked or held, minus slots that already started.
 */
export async function getAvailableSlots(doctorProfile, date, now = new Date()) {
  if (!isInBookingWindow(date, now)) return [];

  await expireStaleHolds(now); // lazy cleanup so freshly expired holds show as free

  const all = generateDaySlots(doctorProfile.availability?.weekly, doctorProfile.availability?.slotMinutes, date);
  if (!all.length) return [];

  const taken = await Appointment.find({
    doctor: doctorProfile.user,
    date,
    status: { $in: ACTIVE_APPOINTMENT_STATUS },
  }).select('startTime');
  const takenSet = new Set(taken.map((a) => a.startTime));

  return all.filter((s) => !takenSet.has(s.startTime) && istToDate(date, s.startTime) > now);
}
