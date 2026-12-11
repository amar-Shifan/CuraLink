import 'dotenv/config';

// Central place for configuration. Every value has a safe development default so the
// app runs with no .env file at all. Production refuses to start without real secrets.
const env = process.env;

const NODE_ENV = env.NODE_ENV || 'development';
const isProd = NODE_ENV === 'production';
const isTest = NODE_ENV === 'test';

export const config = {
  NODE_ENV,
  isProd,
  isTest,
  PORT: Number(env.PORT) || 5000,
  CLIENT_URL: env.CLIENT_URL || 'http://localhost:5173',

  // Database: empty means "use an in-memory MongoDB" (development/test only)
  MONGODB_URI: env.MONGODB_URI || '',

  // JWT
  JWT_ACCESS_SECRET: env.JWT_ACCESS_SECRET || 'dev-access-secret-change-me',
  JWT_REFRESH_SECRET: env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-me',
  ACCESS_TOKEN_TTL: env.ACCESS_TOKEN_TTL || '15m',
  REFRESH_TOKEN_TTL_DAYS: Number(env.REFRESH_TOKEN_TTL_DAYS) || 7,
  // Cross-site deployments (client and API on different domains) need SameSite=None + Secure
  COOKIE_SAMESITE: env.COOKIE_SAMESITE || (isProd ? 'none' : 'lax'),
  COOKIE_SECURE: env.COOKIE_SECURE ? env.COOKIE_SECURE === 'true' : isProd,

  // Payments
  PAYMENT_MODE: env.PAYMENT_MODE === 'razorpay' ? 'razorpay' : 'mock',
  RAZORPAY_KEY_ID: env.RAZORPAY_KEY_ID || '',
  RAZORPAY_KEY_SECRET: env.RAZORPAY_KEY_SECRET || '',

  // File storage
  STORAGE: env.STORAGE === 'cloudinary' ? 'cloudinary' : 'local',
  CLOUDINARY_CLOUD_NAME: env.CLOUDINARY_CLOUD_NAME || '',
  CLOUDINARY_API_KEY: env.CLOUDINARY_API_KEY || '',
  CLOUDINARY_API_SECRET: env.CLOUDINARY_API_SECRET || '',

  // Email: when SMTP_HOST is missing, emails are printed to the console
  SMTP_HOST: env.SMTP_HOST || '',
  SMTP_PORT: Number(env.SMTP_PORT) || 587,
  SMTP_USER: env.SMTP_USER || '',
  SMTP_PASS: env.SMTP_PASS || '',
  EMAIL_FROM: env.EMAIL_FROM || 'CuraLink <no-reply@curalink.dev>',

  // Seed the in-memory database automatically on startup (default on)
  AUTO_SEED: env.AUTO_SEED !== 'false',
};

if (isProd) {
  const missing = ['MONGODB_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'].filter((k) => !env[k]);
  if (missing.length) {
    throw new Error(`Missing required env vars in production: ${missing.join(', ')}`);
  }
}
if (config.PAYMENT_MODE === 'razorpay' && (!config.RAZORPAY_KEY_ID || !config.RAZORPAY_KEY_SECRET)) {
  throw new Error('PAYMENT_MODE=razorpay requires RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET');
}
if (
  config.STORAGE === 'cloudinary' &&
  (!config.CLOUDINARY_CLOUD_NAME || !config.CLOUDINARY_API_KEY || !config.CLOUDINARY_API_SECRET)
) {
  throw new Error('STORAGE=cloudinary requires CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET');
}
