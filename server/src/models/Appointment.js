import mongoose from 'mongoose';
import { ACTIVE_APPOINTMENT_STATUS, APPOINTMENT_STATUS } from '../config/constants.js';

const appointmentSchema = new mongoose.Schema(
  {
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true }, // "YYYY-MM-DD" (IST)
    startTime: { type: String, required: true }, // "HH:mm" (IST)
    endTime: { type: String, required: true },
    startAt: { type: Date, required: true }, // absolute start time, handy for sorting/comparisons
    status: { type: String, enum: APPOINTMENT_STATUS, default: 'pending_payment', index: true },
    fee: { type: Number, required: true },
    platformFee: { type: Number, required: true },
    reason: { type: String, default: '' },
    payment: {
      mode: { type: String, enum: ['mock', 'razorpay'] },
      orderId: String,
      paymentId: String,
      signature: String,
      status: { type: String, enum: ['created', 'paid', 'failed', 'expired'], default: 'created' },
      paidAt: Date,
    },
    expiresAt: { type: Date }, // only meaningful while status = pending_payment
  },
  { timestamps: true }
);

/*
 * The double-booking guard. MongoDB enforces uniqueness of (doctor, date, startTime)
 * but only across documents whose status is pending_payment or confirmed. Cancelled or
 * expired appointments drop out of the index, which frees the slot for someone else.
 * Two concurrent inserts for the same slot: one wins, the other gets E11000 -> HTTP 409.
 */
appointmentSchema.index(
  { doctor: 1, date: 1, startTime: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ACTIVE_APPOINTMENT_STATUS } },
    name: 'unique_active_slot',
  }
);
appointmentSchema.index({ status: 1, expiresAt: 1 });

export const Appointment = mongoose.model('Appointment', appointmentSchema);
