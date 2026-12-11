import request from 'supertest';
import { app, createUser, loginAs, useTestDb } from './helpers.js';

useTestDb();

/** Extracts the refresh cookie ("curalink_rt=...") from a response. */
const refreshCookie = (res) => (res.headers['set-cookie'] || []).find((c) => c.startsWith('curalink_rt='))?.split(';')[0];

describe('auth flow', () => {
  const credentials = { name: 'Asha Rao', email: 'asha@test.dev', password: 'secret123', role: 'patient' };

  it('register -> login -> refresh rotates the cookie -> logout revokes the old refresh token', async () => {
    const reg = await request(app).post('/api/auth/register').send(credentials);
    expect(reg.status).toBe(201);
    expect(reg.body.data.user).toMatchObject({ email: 'asha@test.dev', role: 'patient' });
    expect(reg.body.data.user.passwordHash).toBeUndefined();

    const login = await request(app).post('/api/auth/login').send({ email: credentials.email, password: credentials.password });
    expect(login.status).toBe(200);
    expect(login.body.data.accessToken).toEqual(expect.any(String));
    const cookie1 = refreshCookie(login);
    expect(cookie1).toBeDefined();
    // httpOnly so JavaScript can't read it
    expect(login.headers['set-cookie'].join(';')).toMatch(/HttpOnly/i);

    // The access token works on a protected route
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.data.accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe(credentials.email);

    // Refresh issues a new access token and a new (rotated) refresh cookie
    const refreshed = await request(app).post('/api/auth/refresh').set('Cookie', cookie1);
    expect(refreshed.status).toBe(200);
    const cookie2 = refreshCookie(refreshed);
    expect(cookie2).toBeDefined();
    expect(cookie2).not.toBe(cookie1);

    // Logout revokes every refresh token of the user
    const logout = await request(app).post('/api/auth/logout').set('Cookie', cookie2);
    expect(logout.status).toBe(200);

    const reuseOld = await request(app).post('/api/auth/refresh').set('Cookie', cookie1);
    expect(reuseOld.status).toBe(401);
    const reuseLatest = await request(app).post('/api/auth/refresh').set('Cookie', cookie2);
    expect(reuseLatest.status).toBe(401);
  });

  it('rejects a duplicate email and invalid input', async () => {
    await request(app).post('/api/auth/register').send(credentials).expect(201);
    const dup = await request(app).post('/api/auth/register').send(credentials);
    expect(dup.status).toBe(409);

    const bad = await request(app).post('/api/auth/register').send({ ...credentials, email: 'nope', role: 'admin' });
    expect(bad.status).toBe(400);
    expect(bad.body.success).toBe(false);
  });

  it('rejects a wrong password with a generic message', async () => {
    const user = await createUser('patient');
    const res = await request(app).post('/api/auth/login').send({ email: user.email, password: 'wrong-pass1' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  it('blocked users cannot log in', async () => {
    const user = await createUser('patient', { isBlocked: true });
    const res = await request(app).post('/api/auth/login').send({ email: user.email, password: 'Password@123' });
    expect(res.status).toBe(403);
  });
});

describe('requireRole', () => {
  it('blocks a patient from /api/admin/* with 403', async () => {
    const patient = await createUser('patient');
    const token = await loginAs(patient);
    for (const path of ['/api/admin/stats', '/api/admin/users', '/api/admin/doctors', '/api/admin/appointments']) {
      const res = await request(app).get(path).set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(403);
    }
  });

  it('returns 401 without a token and 200 for an admin', async () => {
    await request(app).get('/api/admin/stats').expect(401);
    const admin = await createUser('admin');
    const token = await loginAs(admin);
    await request(app).get('/api/admin/stats').set('Authorization', `Bearer ${token}`).expect(200);
  });
});
