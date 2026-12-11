import nodemailer from 'nodemailer';
import { config } from '../config/env.js';

// Real SMTP when SMTP_HOST is configured, otherwise emails are printed to the console.
const transporter = config.SMTP_HOST
  ? nodemailer.createTransport({
      host: config.SMTP_HOST,
      port: config.SMTP_PORT,
      secure: config.SMTP_PORT === 465,
      auth: config.SMTP_USER ? { user: config.SMTP_USER, pass: config.SMTP_PASS } : undefined,
    })
  : null;

/** Sends an email. Never throws: a failed email must not fail the request that caused it. */
export async function sendEmail({ to, subject, text }) {
  if (config.isTest) return;
  if (!transporter) {
    console.log(`\n📧 [email:console] To: ${to}\n   Subject: ${subject}\n   ${text.replace(/\n/g, '\n   ')}\n`);
    return;
  }
  try {
    await transporter.sendMail({ from: config.EMAIL_FROM, to, subject, text });
  } catch (err) {
    console.error(`Email to ${to} failed:`, err.message);
  }
}

// ---- Templates -------------------------------------------------------------------

export const emails = {
  appointmentConfirmedPatient: ({ patient, doctor, appt }) => ({
    to: patient.email,
    subject: `Appointment confirmed with Dr. ${doctor.name}`,
    text: `Hi ${patient.name},\n\nYour consultation with Dr. ${doctor.name} is confirmed for ${appt.date} at ${appt.startTime} (IST).\nAmount paid: ₹${appt.fee}\n\nCuraLink`,
  }),
  appointmentConfirmedDoctor: ({ patient, doctor, appt }) => ({
    to: doctor.email,
    subject: `New appointment on ${appt.date} at ${appt.startTime}`,
    text: `Hi Dr. ${doctor.name},\n\n${patient.name} booked a consultation on ${appt.date} at ${appt.startTime} (IST).\nReason: ${appt.reason || 'not provided'}\n\nCuraLink`,
  }),
  doctorApproved: ({ doctor }) => ({
    to: doctor.email,
    subject: 'Your CuraLink application is approved',
    text: `Hi Dr. ${doctor.name},\n\nYour profile is now live. Set your weekly availability so patients can book you.\n\nCuraLink`,
  }),
  doctorRejected: ({ doctor, reason }) => ({
    to: doctor.email,
    subject: 'Update on your CuraLink application',
    text: `Hi Dr. ${doctor.name},\n\nUnfortunately we could not approve your application.\nReason: ${reason}\n\nYou can update your profile and documents and contact support.\n\nCuraLink`,
  }),
};
