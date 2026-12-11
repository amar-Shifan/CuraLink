import mongoose from 'mongoose';
import { BLOOD_GROUPS, GENDERS } from '../config/constants.js';

const patientProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    dob: { type: Date },
    gender: { type: String, enum: [...GENDERS, ''], default: '' },
    phone: { type: String, default: '' },
    bloodGroup: { type: String, enum: [...BLOOD_GROUPS, ''], default: '' },
    allergies: { type: [String], default: [] },
    conditions: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const PatientProfile = mongoose.model('PatientProfile', patientProfileSchema);
