import { User } from '../models/User.js';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { forbidden, unauthorized } from '../utils/AppError.js';
import { verifyAccessToken } from '../utils/tokens.js';

/**
 * Reads "Authorization: Bearer <token>", verifies it and loads the user.
 * We hit the DB on every request so blocks and logouts take effect immediately
 * (the token's tokenVersion must still match the user's current one).
 */
export async function auth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw unauthorized();

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw unauthorized('Session expired');
  }

  const user = await User.findById(payload.sub);
  if (!user || user.tokenVersion !== payload.tv) throw unauthorized('Session expired');
  if (user.isBlocked) throw forbidden('Your account has been blocked');

  req.user = user;
  next();
}

/** Allows only the listed roles, e.g. requireRole('admin'). Use after `auth`. */
export const requireRole =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) throw forbidden();
    next();
  };

/** Doctors must be approved by an admin before using practice features. */
export async function requireApprovedDoctor(req, _res, next) {
  const profile = await DoctorProfile.findOne({ user: req.user._id });
  if (!profile) throw forbidden('Doctor profile not found');
  if (profile.status !== 'approved') throw forbidden('Your application is still under review');
  req.doctorProfile = profile;
  next();
}
