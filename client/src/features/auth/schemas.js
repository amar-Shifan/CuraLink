import { z } from 'zod';
import { SPECIALTY_NAMES } from '../../lib/constants.js';

// Mirrors server/src/validators/auth.validators.js so users see errors before submitting.

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z
  .object({
    role: z.enum(['patient', 'doctor']),
    name: z.string().trim().min(2, 'Name is too short').max(80),
    email: z.string().trim().email('Enter a valid email'),
    password: z
      .string()
      .min(8, 'At least 8 characters')
      .regex(/[A-Za-z]/, 'Include a letter')
      .regex(/\d/, 'Include a number'),
    specialty: z.string().optional(),
    licenseNumber: z.string().trim().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.role !== 'doctor') return;
    if (!SPECIALTY_NAMES.includes(v.specialty)) {
      ctx.addIssue({ code: 'custom', path: ['specialty'], message: 'Choose a specialty' });
    }
    if (!v.licenseNumber || v.licenseNumber.length < 3) {
      ctx.addIssue({ code: 'custom', path: ['licenseNumber'], message: 'Enter your medical license number' });
    }
  });
