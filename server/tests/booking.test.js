import request from 'supertest';
import { Appointment } from '../src/models/index.js';
import { app, createDoctor, createUser, loginAs, tomorrowIST, useTestDb } from './helpers.js';

useTestDb();

describe('booking', () => {
  it('two simultaneous bookings for the same slot: exactly one succeeds, the other gets 409', async () => {
    const { user: doctor } = await createDoctor();
    const [p1, p2] = await Promise.all([createUser('patient'), createUser('patient')]);
    const [t1, t2] = await Promise.all([loginAs(p1), loginAs(p2)]);
    const body = { doctorId: doctor._id.toString(), date: tomorrowIST(), startTime: '10:00', reason: 'Checkup' };

    const responses = await Promise.all([
      request(app).post('/api/appointments').set('Authorization', `Bearer ${t1}`).send(body),
      request(app).post('/api/appointments').set('Authorization', `Bearer ${t2}`).send(body),
    ]);

    const statuses = responses.map((r) => r.status).sort();
    expect(statuses).toEqual([201, 409]);
    expect(responses.find((r) => r.status === 409).body.message).toBe('Slot just got booked, pick another');
    expect(await Appointment.countDocuments({ doctor: doctor._id, startTime: '10:00' })).toBe(1);
  });

  it('pays (mock), confirms, and frees the slot again after cancellation', async () => {
    const { user: doctor } = await createDoctor();
    const patient = await createUser('patient');
    const token = await loginAs(patient);
    const auth = { Authorization: `Bearer ${token}` };
    const date = tomorrowIST();

    const created = await request(app)
      .post('/api/appointments')
      .set(auth)
      .send({ doctorId: doctor._id.toString(), date, startTime: '09:30' });
    expect(created.status).toBe(201);
    expect(created.body.data.order.mode).toBe('mock');
    const id = created.body.data.appointment._id;
    expect(created.body.data.appointment).toMatchObject({ status: 'pending_payment', fee: 500, platformFee: 50 });

    // A failed payment keeps the hold
    await request(app).post(`/api/appointments/${id}/verify-payment`).set(auth).send({ success: false }).expect(402);

    const paid = await request(app).post(`/api/appointments/${id}/verify-payment`).set(auth).send({ success: true });
    expect(paid.status).toBe(200);
    expect(paid.body.data.status).toBe('confirmed');

    const mine = await request(app).get('/api/appointments/me').set(auth);
    expect(mine.body.data.upcoming.map((a) => a._id)).toContain(id);

    // The slot is no longer offered
    const slots = await request(app).get(`/api/doctors/${doctor._id}/slots`).query({ date });
    expect(slots.body.data.slots.map((s) => s.startTime)).not.toContain('09:30');

    // Cancel (more than 2h ahead) releases it
    await request(app).post(`/api/appointments/${id}/cancel`).set(auth).expect(200);
    const after = await request(app).get(`/api/doctors/${doctor._id}/slots`).query({ date });
    expect(after.body.data.slots.map((s) => s.startTime)).toContain('09:30');
  });

  it('rejects times outside the doctor availability', async () => {
    const { user: doctor } = await createDoctor();
    const token = await loginAs(await createUser('patient'));
    const res = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${token}`)
      .send({ doctorId: doctor._id.toString(), date: tomorrowIST(), startTime: '15:00' });
    expect(res.status).toBe(400);
  });
});
