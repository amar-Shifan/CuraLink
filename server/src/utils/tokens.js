import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

export const REFRESH_COOKIE = 'curalink_rt';

/** Short-lived token sent in the JSON body; the client keeps it in memory only. */
export const signAccessToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role, tv: user.tokenVersion }, config.JWT_ACCESS_SECRET, {
    expiresIn: config.ACCESS_TOKEN_TTL,
  });

/**
 * Long-lived token stored in an httpOnly cookie. `tv` (tokenVersion) lets us revoke every
 * refresh token of a user at once; `jti` makes each rotated token unique.
 */
export const signRefreshToken = (user) =>
  jwt.sign(
    { sub: user._id.toString(), tv: user.tokenVersion, jti: crypto.randomUUID() },
    config.JWT_REFRESH_SECRET,
    { expiresIn: `${config.REFRESH_TOKEN_TTL_DAYS}d` }
  );

export const verifyAccessToken = (token) => jwt.verify(token, config.JWT_ACCESS_SECRET);
export const verifyRefreshToken = (token) => jwt.verify(token, config.JWT_REFRESH_SECRET);

const cookieOptions = () => ({
  httpOnly: true, // not readable from JavaScript, so XSS can't steal it
  secure: config.COOKIE_SECURE,
  sameSite: config.COOKIE_SAMESITE,
  path: '/api/auth', // only sent to auth endpoints
});

export const setRefreshCookie = (res, token) =>
  res.cookie(REFRESH_COOKIE, token, {
    ...cookieOptions(),
    maxAge: config.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  });

export const clearRefreshCookie = (res) => res.clearCookie(REFRESH_COOKIE, cookieOptions());
