import { Apple, Baby, Bone, Brain, Droplet, Ear, Eye, Flower2, HeartPulse, Smile, Sparkles, Stethoscope } from 'lucide-react';

// Must match server/src/config/constants.js SPECIALTIES
export const SPECIALTIES = [
  { name: 'General Physician', icon: Stethoscope, blurb: 'Fever, infections, everyday care' },
  { name: 'Cardiology', icon: HeartPulse, blurb: 'Heart and blood pressure' },
  { name: 'Dermatology', icon: Sparkles, blurb: 'Skin, hair and nails' },
  { name: 'Pediatrics', icon: Baby, blurb: 'Infants, children and teens' },
  { name: 'Gynecology', icon: Flower2, blurb: "Women's health and pregnancy" },
  { name: 'Orthopedics', icon: Bone, blurb: 'Bones, joints and sports injuries' },
  { name: 'Neurology', icon: Brain, blurb: 'Headaches, nerves and brain' },
  { name: 'Psychiatry', icon: Smile, blurb: 'Stress, anxiety and mood' },
  { name: 'ENT', icon: Ear, blurb: 'Ear, nose and throat' },
  { name: 'Ophthalmology', icon: Eye, blurb: 'Eyes and vision' },
  { name: 'Gastroenterology', icon: Apple, blurb: 'Stomach and digestion' },
  { name: 'Endocrinology', icon: Droplet, blurb: 'Diabetes, thyroid, hormones' },
];
export const SPECIALTY_NAMES = SPECIALTIES.map((s) => s.name);

export const LANGUAGES = [
  'English', 'Hindi', 'Bengali', 'Marathi', 'Telugu', 'Tamil', 'Gujarati', 'Kannada', 'Malayalam', 'Punjabi', 'Urdu',
];

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const SLOT_OPTIONS = [15, 20, 30];

// Monday-first for display; values are JS day numbers (0 = Sunday)
export const WEEK_DAYS = [
  { value: 1, short: 'Mon', label: 'Monday' },
  { value: 2, short: 'Tue', label: 'Tuesday' },
  { value: 3, short: 'Wed', label: 'Wednesday' },
  { value: 4, short: 'Thu', label: 'Thursday' },
  { value: 5, short: 'Fri', label: 'Friday' },
  { value: 6, short: 'Sat', label: 'Saturday' },
  { value: 0, short: 'Sun', label: 'Sunday' },
];

export const STATUS_STYLES = {
  pending_payment: { label: 'Awaiting payment', tone: 'amber' },
  confirmed: { label: 'Confirmed', tone: 'teal' },
  completed: { label: 'Completed', tone: 'blue' },
  cancelled: { label: 'Cancelled', tone: 'slate' },
  expired: { label: 'Expired', tone: 'slate' },
  pending: { label: 'Pending review', tone: 'amber' },
  approved: { label: 'Approved', tone: 'teal' },
  rejected: { label: 'Rejected', tone: 'red' },
};
