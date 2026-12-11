import { PatientProfile } from '../models/PatientProfile.js';
import { User } from '../models/User.js';

const shape = (user, profile) => ({
  name: user.name,
  email: user.email,
  dob: profile.dob ? profile.dob.toISOString().slice(0, 10) : '',
  gender: profile.gender,
  phone: profile.phone,
  bloodGroup: profile.bloodGroup,
  allergies: profile.allergies,
  conditions: profile.conditions,
});

export async function getMyProfile(req, res) {
  // upsert: older accounts (or ones created by hand) may not have a profile yet
  const profile = await PatientProfile.findOneAndUpdate(
    { user: req.user._id },
    { $setOnInsert: { user: req.user._id } },
    { upsert: true, new: true }
  );
  res.json({ success: true, data: shape(req.user, profile) });
}

export async function updateMyProfile(req, res) {
  const { name, dob, ...rest } = req.body;
  if (name && name !== req.user.name) {
    await User.updateOne({ _id: req.user._id }, { name });
    req.user.name = name;
  }
  const profile = await PatientProfile.findOneAndUpdate(
    { user: req.user._id },
    { ...rest, dob: dob ? new Date(dob) : null },
    { upsert: true, new: true, runValidators: true }
  );
  res.json({ success: true, data: shape(req.user, profile), message: 'Profile saved' });
}
