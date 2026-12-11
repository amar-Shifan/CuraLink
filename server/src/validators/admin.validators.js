import { z } from 'zod';
import { APPOINTMENT_STATUS, DOCTOR_STATUS, ROLES } from '../config/constants.js';
import { optionalString, pageQuery } from './common.js';

export const adminDoctorsQuerySchema = z.object({
  status: optionalString.pipe(z.enum(DOCTOR_STATUS).optional()),
});

export const rejectDoctorSchema = z.object({
  reason: z.string().trim().min(5, 'Give the doctor a short reason (min 5 characters)').max(500),
});

export const adminUsersQuerySchema = z.object({
  role: optionalString.pipe(z.enum(ROLES).optional()),
  q: optionalString.pipe(z.string().max(80).optional()),
  ...pageQuery,
});

export const adminAppointmentsQuerySchema = z.object({
  status: optionalString.pipe(z.enum(APPOINTMENT_STATUS).optional()),
  ...pageQuery,
});
