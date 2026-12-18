/**
 * Regression tests for bugs fixed after the initial release.
 * Same requirements as api.test.ts: a migrated + seeded database in TEST_DATABASE_URL.
 */
import net from 'net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';

let app: Express;
let pool: { end: () => Promise<void> };

type Agent = ReturnType<typeof request.agent>;
async function agentWithCsrf(): Promise<{ agent: Agent; csrf: string }> {
  const agent = request.agent(app);
  const r = await agent.get('/api/csrf-token');
  return { agent, csrf: r.body.csrfToken };
}
async function adminAgent(identifier = 'admin', password = 'Admin@12345') {
  const s = await agentWithCsrf();
  const r = await s.agent.post('/api/admin/auth/login').set('X-CSRF-Token', s.csrf).send({ identifier, password });
  expect(r.status).toBe(200);
  return s;
}
const rand = () => Math.random().toString(36).slice(2, 8);
const randomMobile = () => `9${Math.floor(100000000 + Math.random() * 899999999)}`;

beforeAll(async () => {
  app = (await import('../src/app')).createApp();
  pool = (await import('../src/db')).pool;
});
afterAll(async () => { await pool.end(); });

describe('CSRF', () => {
  it('a same-length token with a non-ASCII byte is rejected with 403, not a 500', async () => {
    // HTTP clients UTF-8 encode headers, so send raw bytes: one 0xE9 byte decodes to a 1-char latin1 string
    const srv = app.listen(0);
    const port = (srv.address() as net.AddressInfo).port;
    const head = `POST /api/public/calculate/auto HTTP/1.1\r\nHost: localhost\r\nCookie: svf_csrf=${'a'.repeat(64)}\r\n`
      + 'Content-Type: application/json\r\nContent-Length: 2\r\nConnection: close\r\nX-CSRF-Token: ';
    const raw = Buffer.concat([Buffer.from(head), Buffer.from([0xe9]), Buffer.from(`${'a'.repeat(63)}\r\n\r\n{}`)]);
    const reply: string = await new Promise((resolve, reject) => {
      const s = net.connect(port, '127.0.0.1', () => s.end(raw));
      let data = ''; s.on('data', (c) => { data += c; }); s.on('close', () => resolve(data)); s.on('error', reject);
    });
    srv.close();
    expect(reply.split('\r\n')[0]).toBe('HTTP/1.1 403 Forbidden');
  });
});

describe('Admin users', () => {
  it('renaming a user to an existing username returns 409 instead of a database error', async () => {
    const { agent, csrf } = await adminAgent();
    const created = await agent.post('/api/admin/users').set('X-CSRF-Token', csrf)
      .send({ name: 'Temp User', username: `tmp_${rand()}`, role: 'STAFF', isActive: true, password: 'Temp@12345' });
    expect(created.status).toBe(201);
    const u = created.body.user;
    const dupName = await agent.put(`/api/admin/users/${u.id}`).set('X-CSRF-Token', csrf)
      .send({ name: u.name, username: 'staff', role: 'STAFF', isActive: true });
    expect(dupName.status).toBe(409);
    const dupMobile = await agent.put(`/api/admin/users/${u.id}`).set('X-CSRF-Token', csrf)
      .send({ name: u.name, username: u.username, mobile: '9000000003', role: 'STAFF', isActive: true });
    expect(dupMobile.status).toBe(409);
  });

  it('a super admin who resets their own password from Admin Users stays signed in', async () => {
    const root = await adminAgent();
    const username = `sa_${rand()}`;
    const created = await root.agent.post('/api/admin/users').set('X-CSRF-Token', root.csrf)
      .send({ name: 'Second Super', username, role: 'SUPER_ADMIN', isActive: true, password: 'First@12345' });
    expect(created.status).toBe(201);
    const me = await adminAgent(username, 'First@12345');
    const upd = await me.agent.put(`/api/admin/users/${created.body.user.id}`).set('X-CSRF-Token', me.csrf)
      .send({ name: 'Second Super', username, role: 'SUPER_ADMIN', isActive: true, password: 'Second@12345' });
    expect(upd.status).toBe(200);
    expect((await me.agent.get('/api/admin/auth/me')).status).toBe(200);
    // the new password works, other sessions of that user are still invalidated
    await adminAgent(username, 'Second@12345');
    // clean up: deactivate the extra super admin
    await root.agent.put(`/api/admin/users/${created.body.user.id}`).set('X-CSRF-Token', root.csrf)
      .send({ name: 'Second Super', username, role: 'SUPER_ADMIN', isActive: false });
  });
});

describe('Enquiry list', () => {
  it('"amount" sort puts enquiries without an amount last', async () => {
    const pub = await agentWithCsrf();
    const g = await pub.agent.post('/api/public/enquiries').set('X-CSRF-Token', pub.csrf)
      .send({ type: 'GENERAL', name: 'General Person', mobile: randomMobile(), consent: true });
    expect(g.status).toBe(201);
    const { agent } = await adminAgent();
    const r = await agent.get('/api/admin/enquiries').query({ sort: 'amount', pageSize: 5 });
    expect(r.status).toBe(200);
    expect(r.body.items[0].requestedAmount).not.toBeNull();
  });
});

describe('Customer profile', () => {
  it('cannot choose a branch that is published but inactive', async () => {
    const admin = await adminAgent();
    const b = await admin.agent.post('/api/admin/branches').set('X-CSRF-Token', admin.csrf).send({
      name: `Inactive Test ${rand()}`, address: '1, Test Street', district: 'Testdistrict', pincode: '600001', phone: '044 12345678', isPublished: true,
    });
    expect(b.status).toBe(201);
    await admin.agent.patch(`/api/admin/branches/${b.body.branch.id}/status`).set('X-CSRF-Token', admin.csrf).send({ isActive: false });

    const c = await agentWithCsrf(); const m = randomMobile();
    const o = await c.agent.post('/api/customer/auth/request-otp').set('X-CSRF-Token', c.csrf).send({ mobile: m });
    await c.agent.post('/api/customer/auth/verify-otp').set('X-CSRF-Token', c.csrf).send({ mobile: m, otp: o.body.devOtp });
    const r = await c.agent.patch('/api/customer/me').set('X-CSRF-Token', c.csrf).send({ preferredBranchId: b.body.branch.id });
    expect(r.status).toBe(400);

    await admin.agent.delete(`/api/admin/branches/${b.body.branch.id}`).set('X-CSRF-Token', admin.csrf);
  });
});

describe('OTP', () => {
  it('tells the client how many digits the OTP has', async () => {
    const c = await agentWithCsrf();
    const r = await c.agent.post('/api/customer/auth/request-otp').set('X-CSRF-Token', c.csrf).send({ mobile: randomMobile() });
    expect(r.status).toBe(200);
    expect(r.body.otpLength).toBe(6);
  });
});
