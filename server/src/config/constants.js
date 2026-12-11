// Fixed domain values shared across models, validators and seed data.

export const ROLES = ['patient', 'doctor', 'admin'];

export const SPECIALTIES = [
  'General Physician',
  'Cardiology',
  'Dermatology',
  'Pediatrics',
  'Gynecology',
  'Orthopedics',
  'Neurology',
  'Psychiatry',
  'ENT',
  'Ophthalmology',
  'Gastroenterology',
  'Endocrinology',
];

export const DOCTOR_STATUS = ['pending', 'approved', 'rejected'];

export const APPOINTMENT_STATUS = ['pending_payment', 'confirmed', 'cancelled', 'completed', 'expired'];

// Statuses that "occupy" a slot. The unique partial index only covers these.
export const ACTIVE_APPOINTMENT_STATUS = ['pending_payment', 'confirmed'];

export const SLOT_MINUTES_OPTIONS = [15, 20, 30];

export const TIMEZONE = 'Asia/Kolkata';
export const IST_OFFSET_MINUTES = 330; // UTC+05:30, India has no daylight saving

export const PLATFORM_FEE_RATE = 0.1; // 10% of the consultation fee
export const PAYMENT_HOLD_MINUTES = 10; // how long a pending payment holds a slot
export const CANCEL_CUTOFF_HOURS = 2; // patients can cancel up to 2h before start
export const BOOKING_WINDOW_DAYS = 14; // slots are offered for today + next 13 days

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const GENDERS = ['male', 'female', 'other'];
