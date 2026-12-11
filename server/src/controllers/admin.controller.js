import { TIMEZONE } from '../config/constants.js';
import { Appointment } from '../models/Appointment.js';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { User } from '../models/User.js';
import { emails, sendEmail } from '../services/email.service.js';
import { badRequest, notFound } from '../utils/AppError.js';
import { escapeRegex, paginated, publicUser } from '../utils/helpers.js';
import { addDays, istToDate, nowIST } from '../utils/time.js';

/** Turns [{ _id: 'pending', count: 2 }, ...] into { pending: 2, ... } with zeros for missing keys. */
const countsBy = (rows, keys) => Object.fromEntries(keys.map((k) => [k, rows.find((r) => r._id === k)?.count || 0]));

export async function getStats(_req, res) {
  const today = nowIST().date;
  const firstDay = addDays(today, -13);

  const [patients, doctorRows, apptRows, money, perDay] = await Promise.all([
    User.countDocuments({ role: 'patient' }),
    DoctorProfile.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Appointment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    // Revenue counts only paid bookings that weren't cancelled
    Appointment.aggregate([
      { $match: { status: { $in: ['confirmed', 'completed'] } } },
      { $group: { _id: null, revenue: { $sum: '$fee' }, platform: { $sum: '$platformFee' } } },
    ]),
    // Bookings created per IST day (unpaid, expired holds are left out)
    Appointment.aggregate([
      { $match: { createdAt: { $gte: istToDate(firstDay) }, status: { $ne: 'expired' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TIMEZONE } },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const doctors = countsBy(doctorRows, ['pending', 'approved', 'rejected']);
  const appointments = countsBy(apptRows, ['pending_payment', 'confirmed', 'cancelled', 'completed', 'expired']);

  // Fill days with no bookings so the chart always has 14 bars
  const bookingsPerDay = Array.from({ length: 14 }, (_, i) => {
    const date = addDays(firstDay, i);
    return { date, count: perDay.find((d) => d._id === date)?.count || 0 };
  });

  res.json({
    success: true,
    data: {
      patients,
      doctors: { ...doctors, total: doctors.pending + doctors.approved + doctors.rejected },
      appointments: { ...appointments, total: Object.values(appointments).reduce((a, b) => a + b, 0) },
      totalRevenue: money[0]?.revenue || 0,
      platformEarnings: money[0]?.platform || 0,
      bookingsPerDay,
    },
  });
}

export async function listDoctors(req, res) {
  const filter = req.query.status ? { status: req.query.status } : {};
  const profiles = await DoctorProfile.find(filter)
    .populate('user', 'name email isBlocked createdAt')
    .sort({ createdAt: -1 })
    .lean();
  const data = profiles
    .filter((p) => p.user)
    .map(({ user, availability, ...p }) => ({
      ...p,
      id: user._id,
      user: { id: user._id, name: user.name, email: user.email, isBlocked: user.isBlocked, createdAt: user.createdAt },
    }));
  res.json({ success: true, data });
}

/** :id is the doctor's user id (same id the public pages use). */
async function setDoctorStatus(id, status, rejectionReason = '') {
  const profile = await DoctorProfile.findOneAndUpdate(
    { user: id },
    { status, rejectionReason },
    { new: true }
  ).populate('user', 'name email');
  if (!profile) throw notFound('Doctor not found');
  return profile;
}

export async function approveDoctor(req, res) {
  const profile = await setDoctorStatus(req.params.id, 'approved');
  sendEmail(emails.doctorApproved({ doctor: profile.user }));
  res.json({ success: true, data: profile, message: `Dr. ${profile.user.name} approved` });
}

export async function rejectDoctor(req, res) {
  const profile = await setDoctorStatus(req.params.id, 'rejected', req.body.reason);
  sendEmail(emails.doctorRejected({ doctor: profile.user, reason: req.body.reason }));
  res.json({ success: true, data: profile, message: `Dr. ${profile.user.name}'s application rejected` });
}

export async function listUsers(req, res) {
  const { role, q, page, limit } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (q) {
    const rx = { $regex: escapeRegex(q), $options: 'i' };
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json(paginated(users.map(publicUser), total, page, limit));
}

async function setBlocked(req, res, isBlocked) {
  const user = await User.findById(req.params.id);
  if (!user) throw notFound('User not found');
  if (user.role === 'admin') throw badRequest('Admins cannot be blocked');
  user.isBlocked = isBlocked;
  // Blocking also revokes every token the user holds, so they're logged out immediately
  if (isBlocked) user.tokenVersion += 1;
  await user.save();
  res.json({ success: true, data: publicUser(user), message: `${user.name} ${isBlocked ? 'blocked' : 'unblocked'}` });
}

export const blockUser = (req, res) => setBlocked(req, res, true);
export const unblockUser = (req, res) => setBlocked(req, res, false);

export async function listAppointments(req, res) {
  const { status, page, limit } = req.query;
  const filter = status ? { status } : {};
  const [items, total] = await Promise.all([
    Appointment.find(filter)
      .populate('patient', 'name email')
      .populate('doctor', 'name email')
      .sort({ startAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Appointment.countDocuments(filter),
  ]);
  res.json(paginated(items, total, page, limit));
}
