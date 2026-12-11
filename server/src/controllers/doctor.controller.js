import mongoose from 'mongoose';
import { Appointment } from '../models/Appointment.js';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { User } from '../models/User.js';
import { saveFile } from '../services/storage.service.js';
import { bookingWindow, getAvailableSlots } from '../services/slots.service.js';
import { badRequest, notFound } from '../utils/AppError.js';
import { escapeRegex, paginated } from '../utils/helpers.js';
import { nowIST } from '../utils/time.js';

/** What the public sees about a doctor (no license number, documents, or status). */
export const publicDoctor = (profile, user) => ({
  id: user._id.toString(),
  name: user.name,
  avatarUrl: user.avatarUrl || '',
  specialty: profile.specialty,
  qualifications: profile.qualifications,
  experienceYears: profile.experienceYears,
  consultationFee: profile.consultationFee,
  languages: profile.languages,
  bio: profile.bio,
  ratingAvg: profile.ratingAvg,
  ratingCount: profile.ratingCount,
  slotMinutes: profile.availability?.slotMinutes,
});

// ---- Public -------------------------------------------------------------------------

const SORTS = {
  fee: { consultationFee: 1, _id: 1 },
  experience: { experienceYears: -1, _id: 1 },
  rating: { ratingAvg: -1, ratingCount: -1, _id: 1 },
};

/**
 * GET /doctors — approved, unblocked doctors with filters, sort and pagination.
 * The doctor's name lives on User, so we $lookup the user to filter by name/blocked.
 */
export async function searchDoctors(req, res) {
  const { specialty, q, language, minFee, maxFee, sort, page, limit } = req.query;

  const match = { status: 'approved' };
  if (specialty) match.specialty = specialty;
  if (language) match.languages = { $regex: `^${escapeRegex(language)}$`, $options: 'i' };
  if (minFee != null || maxFee != null) {
    match.consultationFee = {};
    if (minFee != null) match.consultationFee.$gte = minFee;
    if (maxFee != null) match.consultationFee.$lte = maxFee;
  }

  const userMatch = { 'user.isBlocked': false };
  if (q) {
    const rx = { $regex: escapeRegex(q), $options: 'i' };
    userMatch.$or = [{ 'user.name': rx }, { specialty: rx }, { qualifications: rx }];
  }

  const [result] = await DoctorProfile.aggregate([
    { $match: match },
    { $lookup: { from: 'users', localField: 'user', foreignField: '_id', as: 'user' } },
    { $unwind: '$user' },
    { $match: userMatch },
    { $sort: SORTS[sort] },
    {
      $facet: {
        items: [{ $skip: (page - 1) * limit }, { $limit: limit }],
        total: [{ $count: 'count' }],
      },
    },
  ]);

  const items = result.items.map((p) => publicDoctor(p, p.user));
  res.json(paginated(items, result.total[0]?.count || 0, page, limit));
}

/** Loads an approved, unblocked doctor by their user id, or throws 404. */
async function findPublicDoctor(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) throw notFound('Doctor not found');
  const profile = await DoctorProfile.findOne({ user: id, status: 'approved' }).populate('user');
  if (!profile || !profile.user || profile.user.isBlocked) throw notFound('Doctor not found');
  return profile;
}

export async function getDoctor(req, res) {
  const profile = await findPublicDoctor(req.params.id);
  res.json({ success: true, data: { ...publicDoctor(profile, profile.user), bookingWindow: bookingWindow() } });
}

export async function getDoctorSlots(req, res) {
  const profile = await findPublicDoctor(req.params.id);
  const slots = await getAvailableSlots({ user: profile.user._id, availability: profile.availability }, req.query.date);
  res.json({ success: true, data: { date: req.query.date, slots } });
}

// ---- Doctor (self) ------------------------------------------------------------------

const ownProfile = (profile, user) => ({
  ...publicDoctor(profile, user),
  email: user.email,
  licenseNumber: profile.licenseNumber,
  documents: profile.documents,
  status: profile.status,
  rejectionReason: profile.rejectionReason,
  availability: profile.availability,
});

async function loadOwnProfile(userId) {
  const profile = await DoctorProfile.findOne({ user: userId });
  if (!profile) throw notFound('Doctor profile not found');
  return profile;
}

export async function getMyProfile(req, res) {
  const profile = await loadOwnProfile(req.user._id);
  res.json({ success: true, data: ownProfile(profile, req.user) });
}

export async function updateMyProfile(req, res) {
  const { name, ...fields } = req.body;
  const profile = await loadOwnProfile(req.user._id);
  Object.assign(profile, fields);
  // A rejected doctor who edits their profile goes back into the review queue
  if (profile.status === 'rejected') {
    profile.status = 'pending';
    profile.rejectionReason = '';
  }
  await profile.save();
  if (name && name !== req.user.name) {
    req.user.name = name;
    await User.updateOne({ _id: req.user._id }, { name });
  }
  res.json({ success: true, data: ownProfile(profile, req.user), message: 'Profile saved' });
}

export async function uploadDocument(req, res) {
  if (!req.file) throw badRequest('Choose a file to upload');
  const profile = await loadOwnProfile(req.user._id);
  if (profile.documents.length >= 10) throw badRequest('You can upload at most 10 documents');
  const url = await saveFile(req.file, 'documents');
  const name = (req.body?.name || req.file.originalname || 'Document').toString().slice(0, 100);
  profile.documents.push({ name, url });
  await profile.save();
  res.status(201).json({ success: true, data: profile.documents, message: 'Document uploaded' });
}

export async function updateAvailability(req, res) {
  const profile = req.doctorProfile; // set by requireApprovedDoctor
  profile.availability = req.body;
  await profile.save();
  res.json({ success: true, data: profile.availability, message: 'Availability updated' });
}

export async function getMyAppointments(req, res) {
  const filter = { doctor: req.user._id, status: { $ne: 'expired' } };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.date) filter.date = req.query.date;
  const items = await Appointment.find(filter)
    .sort({ startAt: 1 })
    .populate('patient', 'name email avatarUrl')
    .lean();
  res.json({ success: true, data: items });
}

/** Overview numbers for the doctor dashboard. Earnings = fee minus platform fee. */
export async function getMyStats(req, res) {
  const today = nowIST().date;
  const now = new Date();
  const [todayCount, upcomingCount, completedCount, earnings] = await Promise.all([
    Appointment.countDocuments({ doctor: req.user._id, date: today, status: { $in: ['confirmed', 'completed'] } }),
    Appointment.countDocuments({ doctor: req.user._id, status: 'confirmed', startAt: { $gte: now } }),
    Appointment.countDocuments({ doctor: req.user._id, status: 'completed' }),
    Appointment.aggregate([
      { $match: { doctor: req.user._id, status: { $in: ['confirmed', 'completed'] } } },
      { $group: { _id: null, total: { $sum: { $subtract: ['$fee', '$platformFee'] } } } },
    ]),
  ]);
  res.json({
    success: true,
    data: { todayCount, upcomingCount, completedCount, totalEarnings: earnings[0]?.total || 0 },
  });
}

/** The doctor marks a consultation as done once it has started. */
export async function completeAppointment(req, res) {
  const appt = await Appointment.findOne({ _id: req.params.id, doctor: req.user._id });
  if (!appt) throw notFound('Appointment not found');
  if (appt.status !== 'confirmed') throw badRequest('Only confirmed appointments can be completed');
  if (appt.startAt > new Date()) throw badRequest('You can complete an appointment once it has started');
  appt.status = 'completed';
  await appt.save();
  res.json({ success: true, data: appt, message: 'Marked as completed' });
}
