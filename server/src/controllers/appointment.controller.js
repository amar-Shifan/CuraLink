import { CANCEL_CUTOFF_HOURS, PAYMENT_HOLD_MINUTES, PLATFORM_FEE_RATE } from '../config/constants.js';
import { config } from '../config/env.js';
import { Appointment } from '../models/Appointment.js';
import { findPublicDoctor, specialtyMap } from '../services/doctor.service.js';
import { emails, sendEmail } from '../services/email.service.js';
import { createOrder, verifyPayment } from '../services/payment.service.js';
import { expireStaleHolds, generateDaySlots, isInBookingWindow } from '../services/slots.service.js';
import { AppError, badRequest, conflict, notFound } from '../utils/AppError.js';
import { istToDate } from '../utils/time.js';

/** What the checkout page needs to open the right payment UI. */
const orderInfo = (appt) => ({
  mode: appt.payment.mode,
  orderId: appt.payment.orderId,
  amount: appt.fee * 100, // paise
  currency: 'INR',
  keyId: appt.payment.mode === 'razorpay' ? config.RAZORPAY_KEY_ID : undefined,
});

/**
 * POST /appointments: claims the slot by inserting a pending_payment appointment.
 * The unique partial index guarantees at most one active appointment per doctor/slot,
 * even if two requests arrive at the same instant: the loser gets E11000 -> 409.
 */
export async function createAppointment(req, res) {
  const { doctorId, date, startTime, reason } = req.body;
  const now = new Date();

  const doctor = await findPublicDoctor(doctorId);
  if (!isInBookingWindow(date, now)) throw badRequest('You can only book within the next 14 days');

  const slot = generateDaySlots(doctor.availability.weekly, doctor.availability.slotMinutes, date).find(
    (s) => s.startTime === startTime
  );
  if (!slot) throw badRequest('The doctor is not available at that time');
  const startAt = istToDate(date, startTime);
  if (startAt <= now) throw badRequest('That slot has already started');

  // Free up holds that timed out, so an expired hold doesn't block this booking
  await expireStaleHolds(now);

  const fee = doctor.consultationFee;
  let appt;
  try {
    appt = await Appointment.create({
      patient: req.user._id,
      doctor: doctor.user._id,
      date,
      startTime,
      endTime: slot.endTime,
      startAt,
      status: 'pending_payment',
      fee,
      platformFee: Math.round(fee * PLATFORM_FEE_RATE),
      reason,
      payment: { mode: config.PAYMENT_MODE, status: 'created' },
      expiresAt: new Date(now.getTime() + PAYMENT_HOLD_MINUTES * 60_000),
    });
  } catch (err) {
    if (err.code === 11000) throw conflict('Slot just got booked, pick another');
    throw err;
  }

  try {
    const order = await createOrder({ amount: fee, receipt: appt._id.toString() });
    appt.payment.orderId = order.orderId;
    await appt.save();
  } catch (err) {
    // Couldn't create the payment order: release the slot again
    appt.status = 'expired';
    appt.payment.status = 'failed';
    await appt.save();
    throw err;
  }

  res.status(201).json({ success: true, data: { appointment: appt, order: orderInfo(appt) } });
}

/** GET /appointments/:id: the patient's own appointment, with checkout info. */
export async function getAppointment(req, res) {
  await expireStaleHolds();
  const appt = await Appointment.findOne({ _id: req.params.id, patient: req.user._id }).populate(
    'doctor',
    'name email avatarUrl'
  );
  if (!appt) throw notFound('Appointment not found');
  const specialties = await specialtyMap([appt.doctor._id]);
  res.json({
    success: true,
    data: {
      appointment: { ...appt.toObject(), doctor: { ...appt.doctor.toObject(), specialty: specialties.get(appt.doctor._id.toString()) } },
      order: orderInfo(appt),
    },
  });
}

/** POST /appointments/:id/verify-payment: confirms the booking once payment is proven. */
export async function verifyAppointmentPayment(req, res) {
  const appt = await Appointment.findOne({ _id: req.params.id, patient: req.user._id }).populate(
    'patient doctor',
    'name email'
  );
  if (!appt) throw notFound('Appointment not found');
  if (appt.status === 'confirmed') return res.json({ success: true, data: appt, message: 'Already confirmed' });
  if (appt.status !== 'pending_payment') throw conflict('This booking is no longer awaiting payment');

  const now = new Date();
  if (appt.expiresAt <= now) {
    await Appointment.updateOne({ _id: appt._id, status: 'pending_payment' }, { status: 'expired', 'payment.status': 'expired' });
    throw new AppError(410, 'Payment window expired. Please book the slot again.');
  }

  const body = req.body;
  if (config.PAYMENT_MODE === 'razorpay' && body.razorpay_order_id !== appt.payment.orderId) {
    throw badRequest('Order mismatch');
  }

  const result = verifyPayment({
    orderId: appt.payment.orderId,
    paymentId: body.razorpay_payment_id,
    signature: body.razorpay_signature,
    mockSuccess: body.success,
  });

  if (!result.ok) {
    appt.payment.status = 'failed';
    await appt.save();
    throw new AppError(402, 'Payment failed. You can retry while your slot is held.');
  }

  // Conditional update: only confirm if it's still pending (the expiry job can't race us)
  const confirmed = await Appointment.findOneAndUpdate(
    { _id: appt._id, status: 'pending_payment' },
    {
      status: 'confirmed',
      'payment.status': 'paid',
      'payment.paymentId': result.paymentId,
      'payment.signature': result.signature,
      'payment.paidAt': now,
      $unset: { expiresAt: 1 },
    },
    { new: true }
  );
  if (!confirmed) throw conflict('This booking is no longer awaiting payment');

  const ctx = { patient: appt.patient, doctor: appt.doctor, appt: confirmed };
  sendEmail(emails.appointmentConfirmedPatient(ctx));
  sendEmail(emails.appointmentConfirmedDoctor(ctx));

  res.json({ success: true, data: confirmed, message: 'Payment successful. Appointment confirmed!' });
}

/** POST /appointments/:id/cancel: patients cancel up to 2 hours before the start. */
export async function cancelAppointment(req, res) {
  const appt = await Appointment.findOne({ _id: req.params.id, patient: req.user._id });
  if (!appt) throw notFound('Appointment not found');

  if (appt.status === 'confirmed') {
    const hoursLeft = (appt.startAt.getTime() - Date.now()) / 3_600_000;
    if (hoursLeft <= CANCEL_CUTOFF_HOURS) {
      throw badRequest(`Appointments can only be cancelled more than ${CANCEL_CUTOFF_HOURS} hours before they start`);
    }
    // TODO(roadmap): issue a refund through the payment provider when refunds ship
  } else if (appt.status !== 'pending_payment') {
    throw badRequest('This appointment cannot be cancelled');
  }

  appt.status = 'cancelled';
  await appt.save();
  res.json({ success: true, data: appt, message: 'Appointment cancelled' });
}

/** GET /appointments/me: the patient's appointments split into upcoming and past. */
export async function getMyAppointments(req, res) {
  await expireStaleHolds();
  const now = new Date();
  const items = await Appointment.find({ patient: req.user._id, status: { $ne: 'expired' } })
    .populate('doctor', 'name avatarUrl')
    .sort({ startAt: 1 })
    .lean();

  const specialties = await specialtyMap(items.map((a) => a.doctor._id));
  for (const a of items) a.doctor.specialty = specialties.get(a.doctor._id.toString());

  const isUpcoming = (a) => ['confirmed', 'pending_payment'].includes(a.status) && new Date(a.startAt) >= now;
  res.json({
    success: true,
    data: {
      upcoming: items.filter(isUpcoming),
      past: items.filter((a) => !isUpcoming(a)).reverse(), // most recent first
    },
  });
}
