import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { DoctorProfile, PatientProfile, User } from '../src/models/index.js';
import { addDays, nowIST } from '../src/utils/time.js';

export const app = createApp();
export const PASSWORD = 'Password@123';

/** Call at the top of each test file: fresh in-memory DB per file, emptied after each test. */
export function useTestDb() {
  beforeAll(async () => {
    await connectDB();
  });
  afterEach(async () => {
    await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
  });
  afterAll(async () => {
    await disconnectDB();
  });
}

let counter = 0;

/** Creates a user (and the matching profile) straight in the DB. */
export async function createUser(role = 'patient', overrides = {}) {
  counter += 1;
  const user = await User.create({
    name: `${role} ${counter}`,
    email: `${role}${counter}@test.dev`,
    passwordHash: await bcrypt.hash(PASSWORD, 4),
    role,
    ...overrides,
  });
  if (role === 'patient') await PatientProfile.create({ user: user._id });
  return user;
}

/** An approved doctor available every day 09:00-12:00 with 30-minute slots. */
export async function createDoctor({ status = 'approved', ...profile } = {}) {
  const user = await createUser('doctor');
  const doctorProfile = await DoctorProfile.create({
    user: user._id,
    specialty: 'Cardiology',
    consultationFee: 500,
    licenseNumber: 'TEST-123',
    status,
    availability: {
      weekly: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, start: '09:00', end: '12:00' })),
      slotMinutes: 30,
    },
    ...profile,
  });
  return { user, profile: doctorProfile };
}

/** Logs in through the API and returns the access token. */
export async function loginAs(user) {
  const res = await request(app).post('/api/auth/login').send({ email: user.email, password: PASSWORD });
  return res.body.data.accessToken;
}

export const tomorrowIST = () => addDays(nowIST().date, 1);
