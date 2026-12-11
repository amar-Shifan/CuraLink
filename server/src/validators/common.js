import { z } from 'zod';
import mongoose from 'mongoose';
import { isValidDate } from '../utils/time.js';

export const objectId = z
  .string()
  .refine((v) => mongoose.Types.ObjectId.isValid(v), { message: 'Invalid id' });

export const idParams = z.object({ id: objectId });

export const dateString = z.string().refine(isValidDate, { message: 'Date must be YYYY-MM-DD' });

export const timeString = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be HH:mm');

export const pageQuery = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
};

/** Query strings arrive as "" when a filter is cleared; treat that as "not set". */
export const optionalString = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined));
