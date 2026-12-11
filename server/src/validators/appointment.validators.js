import { z } from 'zod';
import { dateString, objectId, timeString } from './common.js';

export const createAppointmentSchema = z.object({
  doctorId: objectId,
  date: dateString,
  startTime: timeString,
  reason: z.string().trim().max(500, 'Keep the reason under 500 characters').default(''),
});

// Mock mode sends { success }, Razorpay mode sends the three razorpay_* fields
export const verifyPaymentSchema = z.object({
  success: z.boolean().optional(),
  razorpay_order_id: z.string().optional(),
  razorpay_payment_id: z.string().optional(),
  razorpay_signature: z.string().optional(),
});
