import request from 'supertest';
import { Appointment } from '../src/models/index.js';
import { generateDaySlots, getAvailableSlots } from '../src/services/slots.service.js';
import { addDays, dayOfWeek, istToDate, nowIST } from '../src/utils/time.js';
import { app, createDoctor, createUser, tomorrowIST, useTestDb } from './helpers.js';

useTestDb();

describe('generateDaySlots (pure)', () => {
  const monday = '2026-12-14';
  const weekly = [
    { day: 1, start: '09:00', end: '10:00' },
    { day: 1, start: '17:00', end: '17:50' }, // 17:40 slot would overrun -> dropped
    { day: 3, start: '09:00', end: '12:00' },
  ];

  it('only uses the ranges of that weekday', () => {
    expect(dayOfWeek(monday)).toBe(1);
    expect(generateDaySlots(weekly, 20, monday).map((s) => s.startTime)).toEqual(['09:00', '09:20', '09:40', '17:00', '17:20']);
    expect(generateDaySlots(weekly, 20, '2026-12-15')).toEqual([]); // Tuesday: no availability
  });

  it('sets endTime from the slot length', () => {
    expect(generateDaySlots(weekly, 30, monday)[0]).toEqual({ startTime: '09:00', endTime: '09:30' });
  });
});

describe('getAvailableSlots', () => {
  it('excludes past slots and booked slots', async () => {
    const { user: doctor, profile } = await createDoctor(); // every day 09:00-12:00, 30 min
    const patient = await createUser('patient');
    const today = nowIST().date;
    const now = istToDate(today, '10:10'); // pretend it's 10:10 IST

    // Someone already booked 11:00 today
    await Appointment.create({
      patient: patient._id,
      doctor: doctor._id,
      date: today,
      startTime: '11:00',
      endTime: '11:30',
      startAt: istToDate(today, '11:00'),
      status: 'confirmed',
      fee: 500,
      platformFee: 50,
    });

    const slots = await getAvailableSlots(profile, today, now);
    expect(slots.map((s) => s.startTime)).toEqual(['10:30', '11:30']);
  });

  it('frees slots held by expired unpaid bookings and only covers 14 days', async () => {
    const { user: doctor, profile } = await createDoctor();
    const patient = await createUser('patient');
    const date = tomorrowIST();

    await Appointment.create({
      patient: patient._id,
      doctor: doctor._id,
      date,
      startTime: '09:00',
      endTime: '09:30',
      startAt: istToDate(date, '09:00'),
      status: 'pending_payment',
      fee: 500,
      platformFee: 50,
      expiresAt: new Date(Date.now() - 1000), // hold already ran out
    });

    const slots = await getAvailableSlots(profile, date);
    expect(slots.map((s) => s.startTime)).toContain('09:00');
    expect(slots).toHaveLength(6);

    expect(await getAvailableSlots(profile, addDays(nowIST().date, 14))).toEqual([]);
  });

  it('GET /api/doctors/:id/slots returns the free slots', async () => {
    const { user: doctor } = await createDoctor();
    const res = await request(app).get(`/api/doctors/${doctor._id}/slots`).query({ date: tomorrowIST() });
    expect(res.status).toBe(200);
    expect(res.body.data.slots.map((s) => s.startTime)).toEqual(['09:00', '09:30', '10:00', '10:30', '11:00', '11:30']);

    const bad = await request(app).get(`/api/doctors/${doctor._id}/slots`).query({ date: '2026-02-30' });
    expect(bad.status).toBe(400);
  });
});
