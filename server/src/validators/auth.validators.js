import { z } from 'zod';
import { SPECIALTIES } from '../config/constants.js';

const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password is too long') // bcrypt only uses the first 72 bytes
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');

const base = {
  name: z.string().trim().min(2, 'Name is too short').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password,
};

// Admin accounts can't be created through the API: only "patient" or "doctor" are accepted.
export const registerSchema = z.discriminatedUnion(
  'role',
  [
    z.object({ ...base, role: z.literal('patient') }),
    z.object({
      ...base,
      role: z.literal('doctor'),
      specialty: z.enum(SPECIALTIES, { message: 'Choose a specialty' }),
      licenseNumber: z.string().trim().min(3, 'Enter your medical license number').max(40),
    }),
  ],
  { errorMap: () => ({ message: 'Role must be patient or doctor' }) }
);

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});
