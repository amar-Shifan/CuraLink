import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import bcrypt from 'bcryptjs';
import { Appointment, DoctorProfile, PatientProfile, User } from '../src/models/index.js';
import { PAYMENT_HOLD_MINUTES, PLATFORM_FEE_RATE } from '../src/config/constants.js';
import { UPLOADS_DIR } from '../src/services/storage.service.js';
import { generateDaySlots } from '../src/services/slots.service.js';
import { addDays, istToDate, nowIST } from '../src/utils/time.js';

export const DEMO_PASSWORD = 'Password@123';

// Weekly availability presets (0 = Sunday). Times are IST.
const weekdays = (start, end) => [1, 2, 3, 4, 5].map((day) => ({ day, start, end }));
const AVAILABILITY = {
  fullWeek: [...weekdays('09:00', '13:00'), ...weekdays('17:00', '20:00'), { day: 6, start: '10:00', end: '14:00' }],
  mornings: [...[1, 2, 3, 4, 5, 6].map((day) => ({ day, start: '08:00', end: '12:00' }))],
  evenings: [...[0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, start: '16:00', end: '21:00' }))],
  alternate: [1, 3, 5].map((day) => ({ day, start: '10:00', end: '18:00' })).concat({ day: 0, start: '10:00', end: '13:00' }),
  lateNight: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, start: '19:00', end: '23:30' })),
};

const DOCTORS = [
  { name: 'Ananya Sharma', specialty: 'General Physician', fee: 400, exp: 9, langs: ['English', 'Hindi'], q: 'MBBS, MD (Internal Medicine)', avail: 'fullWeek', slot: 20, rating: [4.7, 132] },
  { name: 'Rohan Mehta', specialty: 'Cardiology', fee: 1200, exp: 16, langs: ['English', 'Hindi', 'Gujarati'], q: 'MBBS, MD, DM (Cardiology)', avail: 'mornings', slot: 30, rating: [4.9, 210] },
  { name: 'Priya Iyer', specialty: 'Dermatology', fee: 800, exp: 11, langs: ['English', 'Tamil'], q: 'MBBS, MD (Dermatology)', avail: 'evenings', slot: 20, rating: [4.6, 98] },
  { name: 'Arjun Reddy', specialty: 'Orthopedics', fee: 900, exp: 13, langs: ['English', 'Telugu', 'Hindi'], q: 'MBBS, MS (Orthopaedics)', avail: 'alternate', slot: 30, rating: [4.5, 76] },
  { name: 'Kavya Nair', specialty: 'Pediatrics', fee: 600, exp: 8, langs: ['English', 'Malayalam'], q: 'MBBS, DCH, MD (Paediatrics)', avail: 'fullWeek', slot: 15, rating: [4.8, 154] },
  { name: 'Vikram Singh', specialty: 'Psychiatry', fee: 1000, exp: 14, langs: ['English', 'Hindi', 'Punjabi'], q: 'MBBS, MD (Psychiatry)', avail: 'lateNight', slot: 30, rating: [4.7, 88] },
  { name: 'Meera Banerjee', specialty: 'Gynecology', fee: 700, exp: 12, langs: ['English', 'Bengali', 'Hindi'], q: 'MBBS, MS (Obstetrics & Gynaecology)', avail: 'mornings', slot: 20, rating: [4.6, 119] },
  { name: 'Sameer Khan', specialty: 'ENT', fee: 300, exp: 6, langs: ['English', 'Hindi', 'Urdu'], q: 'MBBS, MS (ENT)', avail: 'evenings', slot: 15, rating: [4.3, 41] },
  { name: 'Neha Kulkarni', specialty: 'Neurology', fee: 1100, exp: 10, langs: ['English', 'Marathi', 'Hindi'], q: 'MBBS, MD, DM (Neurology)', avail: 'alternate', slot: 30, rating: [0, 0], pending: true },
  { name: 'Aditya Joshi', specialty: 'Ophthalmology', fee: 500, exp: 5, langs: ['English', 'Hindi'], q: 'MBBS, MS (Ophthalmology)', avail: 'mornings', slot: 20, rating: [0, 0], pending: true },
];

const PATIENTS = [
  { name: 'Rahul Verma', gender: 'male', dob: '1990-04-12', blood: 'B+', allergies: ['Penicillin'], conditions: ['Asthma'] },
  { name: 'Sneha Patel', gender: 'female', dob: '1995-09-03', blood: 'O+', allergies: [], conditions: [] },
  { name: 'Amit Gupta', gender: 'male', dob: '1978-01-25', blood: 'A+', allergies: ['Peanuts'], conditions: ['Type 2 diabetes', 'Hypertension'] },
  { name: 'Fatima Sheikh', gender: 'female', dob: '1987-12-08', blood: 'AB-', allergies: ['Dust'], conditions: ['Migraine'] },
];

// [patientIndex, doctorIndex, dayOffset, status]: about 15-17 appointments across ±7 days
const APPOINTMENTS = [
  [0, 0, -7, 'completed'], [1, 1, -6, 'completed'], [2, 2, -5, 'completed'], [3, 4, -4, 'cancelled'],
  [0, 5, -3, 'completed'], [1, 6, -2, 'expired'], [2, 7, -2, 'completed'], [3, 0, -1, 'completed'],
  [1, 5, 0, 'confirmed'], [0, 2, 1, 'confirmed'], [1, 4, 1, 'confirmed'], [2, 1, 2, 'confirmed'], [3, 5, 3, 'confirmed'],
  [0, 3, 4, 'cancelled'], [1, 7, 5, 'confirmed'], [2, 6, 6, 'confirmed'], [3, 0, 7, 'confirmed'],
];

const REASONS = [
  'Persistent cough for a week', 'Follow-up on blood test results', 'Skin rash on arms',
  'Knee pain after running', 'Fever and body ache', 'Trouble sleeping and anxiety',
  'Routine check-up', 'Ear pain and blocked ear', 'Headaches in the evening',
];

// A tiny valid PDF used as the "uploaded" license document for seeded doctors
const SAMPLE_PDF = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 400 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 66>>stream
BT /F1 18 Tf 40 100 Td (CuraLink sample medical license) Tj ET
endstream endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>
%%EOF`;

/** Wipes every collection and inserts the demo data set. */
export async function seedDatabase({ log = true } = {}) {
  const say = (...args) => log && console.log(...args);
  const now = new Date();

  await Promise.all([User.deleteMany({}), PatientProfile.deleteMany({}), DoctorProfile.deleteMany({}), Appointment.deleteMany({})]);

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOADS_DIR, 'sample-license.pdf'), SAMPLE_PDF);

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  await User.create({ name: 'CuraLink Admin', email: 'admin@curalink.dev', passwordHash, role: 'admin' });

  const doctorUsers = [];
  for (const [i, d] of DOCTORS.entries()) {
    const user = await User.create({ name: d.name, email: `doctor${i + 1}@curalink.dev`, passwordHash, role: 'doctor' });
    const profile = await DoctorProfile.create({
      user: user._id,
      specialty: d.specialty,
      qualifications: d.q,
      experienceYears: d.exp,
      consultationFee: d.fee,
      languages: d.langs,
      bio: `Dr. ${d.name} is a ${d.specialty.toLowerCase()} specialist with ${d.exp} years of experience, focused on clear explanations and practical treatment plans.`,
      licenseNumber: `MCI-${100000 + i * 7919}`,
      documents: [{ name: 'Medical license.pdf', url: '/uploads/sample-license.pdf' }],
      status: d.pending ? 'pending' : 'approved',
      ratingAvg: d.rating[0],
      ratingCount: d.rating[1],
      availability: { weekly: AVAILABILITY[d.avail], slotMinutes: d.slot },
    });
    doctorUsers.push({ user, profile });
  }

  const patientUsers = [];
  for (const [i, p] of PATIENTS.entries()) {
    const user = await User.create({ name: p.name, email: `patient${i + 1}@curalink.dev`, passwordHash, role: 'patient' });
    await PatientProfile.create({
      user: user._id,
      dob: new Date(p.dob),
      gender: p.gender,
      phone: `+91 98${String(10000000 + i * 1234567).slice(0, 8)}`,
      bloodGroup: p.blood,
      allergies: p.allergies,
      conditions: p.conditions,
    });
    patientUsers.push(user);
  }

  // Appointments: pick a real slot from the doctor's availability for each entry
  const today = nowIST(now).date;
  const used = new Set();
  let created = 0;
  for (const [n, [pi, di, offset, status]] of APPOINTMENTS.entries()) {
    const { user: doctor, profile } = doctorUsers[di];
    const isPast = offset < 0;
    let slot = null;
    let date = null;
    // If the doctor doesn't work that day, move further away from today (max 3 days)
    for (let shift = 0; shift < 4 && !slot; shift++) {
      date = addDays(today, offset + (isPast ? -shift : shift));
      const slots = generateDaySlots(profile.availability.weekly, profile.availability.slotMinutes, date);
      slot = slots.find(
        (s, idx) =>
          idx >= n % 4 &&
          !used.has(`${di}|${date}|${s.startTime}`) &&
          (isPast || istToDate(date, s.startTime) > now) // upcoming ones must be in the future
      );
    }
    if (!slot) continue;
    used.add(`${di}|${date}|${slot.startTime}`);

    const startAt = istToDate(date, slot.startTime);
    const fee = profile.consultationFee;
    const paid = ['confirmed', 'completed', 'cancelled'].includes(status);
    // Booked 1-4 days before the visit, but never in the future
    const createdAt = new Date(Math.min(now.getTime() - 3600_000, startAt.getTime() - (1 + (n % 4)) * 86400_000));

    const appt = new Appointment({
      patient: patientUsers[pi]._id,
      doctor: doctor._id,
      date,
      startTime: slot.startTime,
      endTime: slot.endTime,
      startAt,
      status,
      fee,
      platformFee: Math.round(fee * PLATFORM_FEE_RATE),
      reason: REASONS[n % REASONS.length],
      payment: {
        mode: 'mock',
        orderId: `mock_order_seed_${n}`,
        paymentId: paid ? `mock_pay_seed_${n}` : undefined,
        status: paid ? 'paid' : 'expired',
        paidAt: paid ? createdAt : undefined,
      },
      expiresAt: new Date(createdAt.getTime() + PAYMENT_HOLD_MINUTES * 60_000),
      createdAt,
      updatedAt: createdAt,
    });
    await appt.save({ timestamps: false });
    created++;
  }

  say(`Seeded: 1 admin, ${doctorUsers.length} doctors, ${patientUsers.length} patients, ${created} appointments`);
  say(`Logins (password ${DEMO_PASSWORD}): admin@curalink.dev, doctor1..10@curalink.dev, patient1..4@curalink.dev`);
}

// Run directly: `npm run seed`
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { connectDB, disconnectDB } = await import('../src/config/db.js');
  const { inMemory } = await connectDB();
  if (inMemory) {
    console.warn(
      'Note: MONGODB_URI is not set, so this seeds a temporary in-memory DB that disappears now.\n' +
        'The dev server already auto-seeds its own in-memory DB. Set MONGODB_URI to seed a real database.'
    );
  }
  await seedDatabase();
  await disconnectDB();
}
