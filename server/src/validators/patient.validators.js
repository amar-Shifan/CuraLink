import { z } from 'zod';
import { BLOOD_GROUPS, GENDERS } from '../config/constants.js';
import { dateString } from './common.js';

const tagList = z.array(z.string().trim().min(1).max(60)).max(20).default([]);

export const patientProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  dob: z.union([dateString, z.literal('')]).optional(),
  gender: z.enum([...GENDERS, '']).default(''),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d\s-]{0,20}$/, 'Enter a valid phone number')
    .default(''),
  bloodGroup: z.enum([...BLOOD_GROUPS, '']).default(''),
  allergies: tagList,
  conditions: tagList,
});
