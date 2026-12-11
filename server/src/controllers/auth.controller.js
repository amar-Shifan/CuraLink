import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { PatientProfile } from '../models/PatientProfile.js';
import { DoctorProfile } from '../models/DoctorProfile.js';
import { conflict, forbidden, unauthorized } from '../utils/AppError.js';
import { publicUser } from '../utils/helpers.js';
import {
  REFRESH_COOKIE,
  clearRefreshCookie,
  setRefreshCookie,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/tokens.js';

/** For doctors, the client needs the application status to decide which screen to show. */
async function buildSessionUser(user) {
  const result = publicUser(user);
  if (user.role === 'doctor') {
    const profile = await DoctorProfile.findOne({ user: user._id }).select('status rejectionReason');
    result.doctorStatus = profile?.status || 'pending';
    result.rejectionReason = profile?.rejectionReason || '';
  }
  return result;
}

/** Issues a fresh access token + rotated refresh cookie and sends the session. */
async function sendSession(res, user, status = 200) {
  setRefreshCookie(res, signRefreshToken(user));
  res.status(status).json({
    success: true,
    data: { accessToken: signAccessToken(user), user: await buildSessionUser(user) },
  });
}

export async function register(req, res) {
  const { name, email, password, role } = req.body;
  if (await User.exists({ email })) throw conflict('An account with this email already exists');

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash, role });

  if (role === 'doctor') {
    await DoctorProfile.create({
      user: user._id,
      specialty: req.body.specialty,
      licenseNumber: req.body.licenseNumber,
    });
  } else {
    await PatientProfile.create({ user: user._id });
  }
  await sendSession(res, user, 201);
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  // Same message for unknown email and wrong password, so accounts can't be enumerated
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw unauthorized('Invalid email or password');
  }
  if (user.isBlocked) throw forbidden('Your account has been blocked. Contact support.');
  await sendSession(res, user);
}

/**
 * Exchanges the refresh cookie for a new access token and rotates the cookie.
 * The token is rejected if the user's tokenVersion changed (logout / block).
 */
export async function refresh(req, res) {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) throw unauthorized('No refresh token');

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    clearRefreshCookie(res);
    throw unauthorized('Refresh token invalid or expired');
  }

  const user = await User.findById(payload.sub);
  if (!user || user.tokenVersion !== payload.tv) {
    clearRefreshCookie(res);
    throw unauthorized('Refresh token revoked');
  }
  if (user.isBlocked) {
    clearRefreshCookie(res);
    throw forbidden('Your account has been blocked');
  }
  await sendSession(res, user);
}

/**
 * Logout bumps tokenVersion, which revokes every refresh token this user holds
 * (we don't store sessions, so "logout" = "logout everywhere").
 */
export async function logout(req, res) {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (token) {
    try {
      const payload = verifyRefreshToken(token);
      await User.updateOne({ _id: payload.sub, tokenVersion: payload.tv }, { $inc: { tokenVersion: 1 } });
    } catch {
      // an invalid token is already useless; just clear the cookie
    }
  }
  clearRefreshCookie(res);
  res.json({ success: true, message: 'Logged out' });
}

export async function me(req, res) {
  res.json({ success: true, data: await buildSessionUser(req.user) });
}
