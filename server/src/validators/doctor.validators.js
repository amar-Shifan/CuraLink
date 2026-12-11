import { z } from 'zod';
import { APPOINTMENT_STATUS, SLOT_MINUTES_OPTIONS, SPECIALTIES } from '../config/constants.js';
import { toMinutes } from '../utils/time.js';
import { dateString, optionalString, pageQuery, timeString } from './common.js';

export const doctorProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  specialty: z.enum(SPECIALTIES),
  qualifications: z.string().trim().max(200).default(''),
  experienceYears: z.coerce.number().int().min(0).max(70),
  consultationFee: z.coerce.number().int().min(100, 'Minimum fee is ₹100').max(10000, 'Maximum fee is ₹10,000'),
  languages: z.array(z.string().trim().min(2).max(30)).min(1, 'Add at least one language').max(10),
  bio: z.string().trim().max(1000).default(''),
  licenseNumber: z.string().trim().min(3).max(40),
});

export const availabilitySchema = z.object({
  weekly: z
    .array(
      z
        .object({ day: z.number().int().min(0).max(6), start: timeString, end: timeString })
        .refine((w) => toMinutes(w.start) < toMinutes(w.end), { message: 'End time must be after start time' })
    )
    .max(28),
  slotMinutes: z.coerce
    .number()
    .refine((n) => SLOT_MINUTES_OPTIONS.includes(n), { message: 'Slot length must be 15, 20 or 30 minutes' }),
});

export const searchQuerySchema = z.object({
  specialty: optionalString.pipe(z.enum(SPECIALTIES).optional()),
  q: optionalString.pipe(z.string().max(80).optional()),
  language: optionalString,
  minFee: z.coerce.number().min(0).optional(),
  maxFee: z.coerce.number().min(0).optional(),
  sort: z.enum(['fee', 'experience', 'rating']).default('rating'),
  ...pageQuery,
  limit: z.coerce.number().int().min(1).max(50).default(9),
});

export const slotsQuerySchema = z.object({ date: dateString });

export const doctorAppointmentsQuerySchema = z.object({
  status: optionalString.pipe(z.enum(APPOINTMENT_STATUS).optional()),
  date: optionalString.pipe(dateString.optional()),
});
