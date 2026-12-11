import mongoose from 'mongoose';
import { DOCTOR_STATUS, SLOT_MINUTES_OPTIONS, SPECIALTIES } from '../config/constants.js';

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

const weeklySlotSchema = new mongoose.Schema(
  {
    day: { type: Number, min: 0, max: 6, required: true }, // 0 = Sunday
    start: { type: String, match: HHMM, required: true },
    end: { type: String, match: HHMM, required: true },
  },
  { _id: false }
);

const doctorProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    specialty: { type: String, enum: SPECIALTIES, required: true },
    qualifications: { type: String, default: '' },
    experienceYears: { type: Number, min: 0, default: 0 },
    consultationFee: { type: Number, min: 0, default: 500 }, // INR
    languages: { type: [String], default: ['English'] },
    bio: { type: String, default: '' },
    licenseNumber: { type: String, default: '' },
    documents: {
      type: [{ name: String, url: String, _id: false }],
      default: [],
    },
    status: { type: String, enum: DOCTOR_STATUS, default: 'pending', index: true },
    rejectionReason: { type: String, default: '' },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    // All times are Asia/Kolkata
    availability: {
      weekly: { type: [weeklySlotSchema], default: [] },
      slotMinutes: { type: Number, enum: SLOT_MINUTES_OPTIONS, default: 20 },
    },
  },
  { timestamps: true }
);

export const DoctorProfile = mongoose.model('DoctorProfile', doctorProfileSchema);
