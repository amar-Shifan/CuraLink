import mongoose from 'mongoose';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { notFound } from '../utils/AppError.js';

/** Loads an approved, unblocked doctor's profile (with user populated) by user id, or throws 404. */
export async function findPublicDoctor(userId) {
  if (!mongoose.Types.ObjectId.isValid(userId)) throw notFound('Doctor not found');
  const profile = await DoctorProfile.findOne({ user: userId, status: 'approved' }).populate('user');
  if (!profile || !profile.user || profile.user.isBlocked) throw notFound('Doctor not found');
  return profile;
}

/** Map of doctor user id -> specialty, used to enrich appointment lists. */
export async function specialtyMap(doctorIds) {
  const profiles = await DoctorProfile.find({ user: { $in: doctorIds } }).select('user specialty');
  return new Map(profiles.map((p) => [p.user.toString(), p.specialty]));
}
