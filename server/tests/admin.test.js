import request from 'supertest';
import { app, createDoctor, createUser, loginAs, useTestDb } from './helpers.js';

useTestDb();

describe('admin doctor approval', () => {
  it('approving a pending doctor makes them appear in public search', async () => {
    const { user: doctor } = await createDoctor({ status: 'pending', specialty: 'Neurology' });
    const adminToken = await loginAs(await createUser('admin'));

    const before = await request(app).get('/api/doctors').query({ specialty: 'Neurology' });
    expect(before.body.total).toBe(0);
    await request(app).get(`/api/doctors/${doctor._id}`).expect(404);

    const pending = await request(app).get('/api/admin/doctors').query({ status: 'pending' }).set('Authorization', `Bearer ${adminToken}`);
    expect(pending.body.data.map((d) => d.id.toString())).toContain(doctor._id.toString());

    await request(app)
      .patch(`/api/admin/doctors/${doctor._id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const after = await request(app).get('/api/doctors').query({ specialty: 'Neurology' });
    expect(after.body.total).toBe(1);
    expect(after.body.data[0]).toMatchObject({ id: doctor._id.toString(), specialty: 'Neurology' });
    await request(app).get(`/api/doctors/${doctor._id}`).expect(200);
  });

  it('rejecting requires a reason and keeps the doctor hidden', async () => {
    const { user: doctor } = await createDoctor({ status: 'pending' });
    const adminToken = await loginAs(await createUser('admin'));
    const auth = { Authorization: `Bearer ${adminToken}` };

    await request(app).patch(`/api/admin/doctors/${doctor._id}/reject`).set(auth).send({}).expect(400);
    const res = await request(app).patch(`/api/admin/doctors/${doctor._id}/reject`).set(auth).send({ reason: 'License not verifiable' });
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('rejected');

    const search = await request(app).get('/api/doctors');
    expect(search.body.total).toBe(0);
  });

  it('blocking a user revokes their session and hides blocked doctors', async () => {
    const { user: doctor } = await createDoctor();
    const patient = await createUser('patient');
    const patientToken = await loginAs(patient);
    const auth = { Authorization: `Bearer ${await loginAs(await createUser('admin'))}` };

    await request(app).patch(`/api/admin/users/${patient._id}/block`).set(auth).expect(200);
    await request(app).get('/api/auth/me').set('Authorization', `Bearer ${patientToken}`).expect(401);

    expect((await request(app).get('/api/doctors')).body.total).toBe(1);
    await request(app).patch(`/api/admin/users/${doctor._id}/block`).set(auth).expect(200);
    expect((await request(app).get('/api/doctors')).body.total).toBe(0);
  });

  it('stats returns counts and 14 days of bookings', async () => {
    await createDoctor({ status: 'pending' });
    await createUser('patient');
    const res = await request(app).get('/api/admin/stats').set('Authorization', `Bearer ${await loginAs(await createUser('admin'))}`);
    expect(res.status).toBe(200);
    expect(res.body.data.patients).toBe(1);
    expect(res.body.data.doctors.pending).toBe(1);
    expect(res.body.data.bookingsPerDay).toHaveLength(14);
  });
});
