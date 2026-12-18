/**
 * End-to-end API tests against a real PostgreSQL database.
 * Run with: TEST_DATABASE_URL=postgresql://.../sri_velavan_test npm test
 * (the test database must be migrated + seeded first – see docs/DEPLOYMENT.md)
 */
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
const randomMobile = () => `9${Math.floor(100000000 + Math.random() * 899999999)}`;

const BIKE = { category: 'TWO_WHEELER', vehicleCondition: 'NEW', vehiclePrice: 120000, downPayment: 20000, tenureMonths: 24 };
const calculatorLogin = (m: { agent: Agent; csrf: string }, body: object = {}) => m.agent.post('/api/public/calculator-login').set('X-CSRF-Token', m.csrf)
  .send({ name: 'Calc Visitor', mobile: randomMobile(), inputs: BIKE, ...body });
async function calculatorAgent() {
  const m = await agentWithCsrf();
  expect((await calculatorLogin(m)).status).toBe(201);
  return m;
}

beforeAll(async () => {
  const mod = await import('../src/app');
  app = mod.createApp();
  pool = (await import('../src/db')).pool;
});
afterAll(async () => { await pool.end(); });

let autoRef = '';
let autoEnquiryId = '';
let firstMobile = '';
let customerAgent: Agent; let customerCsrf = '';

describe('Public website APIs', () => {
  it('health check', async () => {
    const r = await request(app).get('/api/health');
    expect(r.status).toBe(200);
    expect(r.body.db).toBe('ok');
  });
  it('site content + published rates', async () => {
    const r = await request(app).get('/api/public/site');
    expect(r.status).toBe(200);
    expect(r.body.content.hero.headline).toBeTruthy();
    expect(r.body.rates.GOLD_22K.ratePerGram).toBeGreaterThan(0);
  });
  it('only published branches are listed', async () => {
    const r = await request(app).get('/api/public/branches');
    expect(r.status).toBe(200);
    expect(r.body.branches.length).toBeGreaterThan(0);
    expect(r.body.branches.find((b: { slug: string }) => b.slug === 'chennai-t-nagar')).toBeUndefined();
  });
  it('auto finance config hides interest rates and admin fields', async () => {
    const r = await request(app).get('/api/public/auto-finance');
    expect(r.body.categories).toHaveLength(3);
    expect(r.body.categories[0].updatedById).toBeUndefined();
    expect(JSON.stringify(r.body)).not.toMatch(/interestRate|calculationMethod/i);
    expect(r.body.categories.map((c: { hasVehicleCondition: boolean }) => c.hasVehicleCondition)).toEqual([true, true, true]);
  });
});

describe('CSRF protection', () => {
  it('rejects state-changing requests without a token', async () => {
    const r = await request(app).post('/api/public/calculate/auto').send({ category: 'TWO_WHEELER', vehiclePrice: 120000, downPayment: 20000, tenureMonths: 24 });
    expect(r.status).toBe(403);
  });
});

describe('EMI calculator login', () => {
  const adminList = async (q: string) => {
    const m = await agentWithCsrf();
    await m.agent.post('/api/admin/auth/login').set('X-CSRF-Token', m.csrf).send({ identifier: 'admin', password: 'Admin@12345' });
    const list = (await m.agent.get(`/api/admin/customers?q=${q}`)).body;
    const calculations = list.items[0] ? (await m.agent.get(`/api/admin/customers/${list.items[0].id}`)).body.customer.calculations : [];
    return { ...list, calculations };
  };
  it('the EMI is not given without a login', async () => {
    const { agent, csrf } = await agentWithCsrf();
    const r = await agent.post('/api/public/calculate/auto').set('X-CSRF-Token', csrf).send(BIKE);
    expect(r.status).toBe(401); expect(r.body.result).toBeUndefined();
    const bad = await agent.post('/api/public/calculate/auto').set('X-CSRF-Token', csrf).send({ ...BIKE, downPayment: 1000 });
    expect(bad.status).toBe(422); expect(bad.body.error.fields[0].field).toBe('downPayment');
    expect((await agent.get('/api/public/calculator-login')).body.login).toBeNull();
  });
  it('rejects a bad name, mobile or loan detail and saves nothing', async () => {
    const m = await agentWithCsrf(); const mobile = randomMobile();
    expect((await calculatorLogin(m, { mobile: '12345' })).status).toBe(400);
    expect((await calculatorLogin(m, { mobile, name: 'A' })).status).toBe(400);
    const r = await calculatorLogin(m, { mobile, inputs: { ...BIKE, downPayment: 1000 } });
    expect(r.status).toBe(422); expect(r.body.error.fields[0].field).toBe('downPayment');
    expect((await adminList(mobile)).total).toBe(0);
  });
  it('returns the EMI, saves the visitor for the admin and keeps the latest figures', async () => {
    const m = await agentWithCsrf(); const mobile = randomMobile();
    const r = await calculatorLogin(m, { name: 'Ravi Kumar', mobile: `+91 ${mobile}` });
    expect(r.status).toBe(201); expect(r.body.result.monthlyEmi).toBeGreaterThan(0);
    expect(JSON.stringify(r.body)).not.toMatch(/interest|flat/i);
    expect((await m.agent.get('/api/public/calculator-login')).body.login).toEqual({ name: 'Ravi Kumar', mobile });
    const calc = (b: object) => m.agent.post('/api/public/calculate/auto').set('X-CSRF-Token', m.csrf).send({ ...BIKE, ...b });
    expect((await calc({ vehiclePrice: 150000 })).status).toBe(200); // only looking: not saved
    let list = await adminList(mobile);
    expect(list.total).toBe(1);
    expect(list.items[0]).toMatchObject({ name: 'Ravi Kumar', mobile, kind: 'EMI', followUp: 'TO_CALL', totalEnquiries: 0, lastLoan: { category: 'TWO_WHEELER', vehicleCondition: 'NEW', amount: 100000, tenureMonths: 24 } });
    expect(list.calculations).toMatchObject([{ category: 'TWO_WHEELER', vehicleCondition: 'NEW', vehiclePrice: 120000, financeAmount: 100000, tenureMonths: 24 }]);
    const changed = await calc({ vehiclePrice: 130000, vehicleCondition: 'USED', save: true });
    list = await adminList(mobile);
    expect(list.total).toBe(1);
    expect(list.calculations).toHaveLength(1);
    expect(list.calculations[0]).toMatchObject({ vehicleCondition: 'USED', vehiclePrice: 130000, financeAmount: 110000, monthlyEmi: changed.body.result.monthlyEmi });
    await m.agent.delete('/api/public/calculator-login').set('X-CSRF-Token', m.csrf);
    expect((await calc({})).status).toBe(401);
  });
  it('does not open a customer account, and the list is for admins only', async () => {
    const m = await agentWithCsrf();
    await calculatorLogin(m);
    expect((await m.agent.get('/api/customer/me')).status).toBe(401);
    expect((await m.agent.get('/api/admin/customers')).status).toBe(401);
  });
});

describe('Sign in without OTP', () => {
  it('saves the sign-in, then completes the same row with the first calculation', async () => {
    const m = await agentWithCsrf(); const mobile = randomMobile();
    const r = await calculatorLogin(m, { name: 'Sign In Only', mobile, inputs: undefined });
    expect(r.status).toBe(201); expect(r.body.result).toBeNull();
    const a = await agentWithCsrf();
    await a.agent.post('/api/admin/auth/login').set('X-CSRF-Token', a.csrf).send({ identifier: 'admin', password: 'Admin@12345' });
    const list = async () => (await a.agent.get(`/api/admin/customers?q=${mobile}`)).body;
    expect((await list()).items).toMatchObject([{ name: 'Sign In Only', kind: 'SIGNIN', lastLoan: null }]);
    await m.agent.post('/api/public/calculate/auto').set('X-CSRF-Token', m.csrf).send({ ...BIKE, save: true });
    expect((await list()).items).toMatchObject([{ name: 'Sign In Only', kind: 'EMI', lastLoan: { category: 'TWO_WHEELER', amount: 100000 } }]);
  });
  it('one mobile is one customer: calculations, enquiries and follow-up together', async () => {
    const m = await agentWithCsrf(); const mobile = randomMobile();
    await calculatorLogin(m, { name: 'First Name', mobile });
    await calculatorLogin(await agentWithCsrf(), { name: 'Other Name', mobile });
    const sent = await m.agent.post('/api/public/enquiries').set('X-CSRF-Token', m.csrf).send({ type: 'GENERAL', subject: 'Gold loan', name: 'First Name', mobile, consent: true });
    expect(sent.status).toBe(201);
    const a = await agentWithCsrf();
    await a.agent.post('/api/admin/auth/login').set('X-CSRF-Token', a.csrf).send({ identifier: 'staff', password: 'Staff@12345' });
    const list = async (extra: object = {}) => (await a.agent.get('/api/admin/customers').query({ q: mobile, ...extra })).body;
    const all = await list();
    expect(all).toMatchObject({ total: 1, items: [{ name: 'First Name', kind: 'ENQUIRY', totalEnquiries: 1, lastLoan: { type: 'GENERAL', subject: 'Gold loan' } }] });
    expect([(await list({ kind: 'ENQUIRY' })).total, (await list({ kind: 'EMI' })).total, (await list({ kind: 'SIGNIN' })).total]).toEqual([1, 0, 0]);
    const { id } = all.items[0];
    const d = (await a.agent.get(`/api/admin/customers/${id}`)).body.customer;
    expect(d.calculations.map((c: { name: string }) => c.name).sort()).toEqual(['First Name', 'Other Name']);
    expect(d.enquiries).toMatchObject([{ subject: 'Gold loan', status: 'SUBMITTED' }]);
    const set = (followUp: string) => a.agent.patch(`/api/admin/customers/${id}/follow-up`).set('X-CSRF-Token', a.csrf).send({ followUp });
    expect((await set('MAYBE')).status).toBe(400);
    expect((await set('INTERESTED')).status).toBe(200);
    expect([(await list({ followUp: 'INTERESTED' })).total, (await list({ followUp: 'TO_CALL' })).total]).toEqual([1, 0]);
  });
});

describe('Calculator + enquiry submission', () => {
  it('calculates on the server', async () => {
    const { agent, csrf } = await calculatorAgent();
    const r = await agent.post('/api/public/calculate/auto').set('X-CSRF-Token', csrf)
      .send({ category: 'TWO_WHEELER', vehiclePrice: 120000, downPayment: 20000, tenureMonths: 24 });
    expect(r.status).toBe(200);
    expect(r.body.result.financeAmount).toBe(100000);
    expect(r.body.result.totalRepayment).toBe(124000); // new vehicle is the default: 12% flat
    expect(r.body.result.interestAmount).toBeUndefined(); // interest is never sent to customers
  });
  it('two-wheeler: new = 12%, old = 24%, without showing interest', async () => {
    const { agent, csrf } = await calculatorAgent();
    const run = async (extra: object) => (await agent.post('/api/public/calculate/auto').set('X-CSRF-Token', csrf)
      .send({ category: 'TWO_WHEELER', vehiclePrice: 120000, downPayment: 18000, tenureMonths: 24, ...extra })).body.result;
    const fresh = await run({ vehicleCondition: 'NEW' }); const old = await run({ vehicleCondition: 'USED' });
    expect(fresh.monthlyEmi).toBe(5270); // (102000 + 24480) / 24
    expect(old.monthlyEmi).toBe(6290); // (102000 + 48960) / 24
    expect(old.yearlySchedule[0].amountPaid).toBe(75480);
    expect(JSON.stringify(old)).not.toMatch(/interest|flat|rate/i);
  });
  it.each([['FOUR_WHEELER', 850000, 170000], ['HEAVY_VEHICLE', 3200000, 800000]])('%s: new = 12%, old = 24%, without showing interest', async (category, vehiclePrice, downPayment) => {
    const { agent, csrf } = await calculatorAgent();
    const run = async (vehicleCondition: string) => (await agent.post('/api/public/calculate/auto').set('X-CSRF-Token', csrf)
      .send({ category, vehiclePrice, downPayment, tenureMonths: 48, vehicleCondition })).body.result;
    const emi = (monthlyRate: number) => ((vehiclePrice - downPayment) * monthlyRate) / (1 - (1 + monthlyRate) ** -48); // reducing balance
    const old = await run('USED');
    expect((await run('NEW')).monthlyEmi).toBeCloseTo(emi(0.01), 1);
    expect(old.monthlyEmi).toBeCloseTo(emi(0.02), 1);
    expect(JSON.stringify(old)).not.toMatch(/interest|flat|rate/i);
  });
  it('returns field errors for invalid inputs', async () => {
    const { agent, csrf } = await calculatorAgent();
    const r = await agent.post('/api/public/calculate/auto').set('X-CSRF-Token', csrf)
      .send({ category: 'TWO_WHEELER', vehiclePrice: 120000, downPayment: 1000, tenureMonths: 24 });
    expect(r.status).toBe(422);
    expect(r.body.error.fields[0].field).toBe('downPayment');
  });
  it('never trusts the browser calculation – recalculates and records the difference', async () => {
    const { agent, csrf } = await agentWithCsrf();
    firstMobile = randomMobile();
    const branches = (await request(app).get('/api/public/branches')).body.branches;
    const r = await agent.post('/api/public/enquiries').set('X-CSRF-Token', csrf).send({
      type: 'AUTO', inputs: { category: 'TWO_WHEELER', vehicleCondition: 'USED', vehiclePrice: 120000, downPayment: 20000, tenureMonths: 24 },
      customerCalculation: { financeAmount: 150000, monthlyEmi: 10, interestAmount: 1 }, // tampered
      name: 'Test Customer', mobile: `+91 ${firstMobile}`, branchId: branches[0].id, consent: true,
    });
    expect(r.status).toBe(201);
    expect(r.body.referenceNo).toMatch(/^SVF-AF-\d{6}-[A-Z0-9]{5}$/);
    expect(r.body.calculation.financeAmount).toBe(100000);
    autoRef = r.body.referenceNo;
  });
  it('rejects invalid Indian mobile numbers', async () => {
    const { agent, csrf } = await agentWithCsrf();
    const r = await agent.post('/api/public/enquiries').set('X-CSRF-Token', csrf).send({
      type: 'GENERAL', name: 'Test', mobile: '1234567890', consent: true,
    });
    expect(r.status).toBe(400);
  });
  it('gold enquiry uses the published rate', async () => {
    const { agent, csrf } = await agentWithCsrf();
    const r = await agent.post('/api/public/enquiries').set('X-CSRF-Token', csrf).send({
      type: 'GOLD', inputs: { metal: 'GOLD_22K', grossWeight: 10, purityCode: '22K' }, name: 'Gold Customer', mobile: firstMobile, consent: true,
    });
    expect(r.status).toBe(201);
    expect(r.body.calculation.eligibleLoanAmount).toBeLessThan(r.body.calculation.estimatedMetalValue);
  });
});

describe('Customer OTP login & data isolation', () => {
  it('rejects wrong OTP then logs in with the correct OTP', async () => {
    const s = await agentWithCsrf(); customerAgent = s.agent; customerCsrf = s.csrf;
    const req1 = await customerAgent.post('/api/customer/auth/request-otp').set('X-CSRF-Token', customerCsrf).send({ mobile: firstMobile });
    expect(req1.status).toBe(200);
    expect(req1.body.devOtp).toMatch(/^\d{6}$/);
    const again = await customerAgent.post('/api/customer/auth/request-otp').set('X-CSRF-Token', customerCsrf).send({ mobile: firstMobile });
    expect(again.status).toBe(429); // resend cooldown
    const wrong = req1.body.devOtp === '000000' ? '111111' : '000000';
    const bad = await customerAgent.post('/api/customer/auth/verify-otp').set('X-CSRF-Token', customerCsrf).send({ mobile: firstMobile, otp: wrong });
    expect(bad.status).toBe(400);
    expect(bad.body.error.message).toMatch(/attempt/);
    const ok = await customerAgent.post('/api/customer/auth/verify-otp').set('X-CSRF-Token', customerCsrf).send({ mobile: firstMobile, otp: req1.body.devOtp });
    expect(ok.status).toBe(200);
    // OTP cannot be reused
    const reuse = await customerAgent.post('/api/customer/auth/verify-otp').set('X-CSRF-Token', customerCsrf).send({ mobile: firstMobile, otp: req1.body.devOtp });
    expect(reuse.status).toBe(400);
  });
  it('customer sees only their own enquiries, without internal data', async () => {
    const r = await customerAgent.get('/api/customer/enquiries');
    expect(r.status).toBe(200);
    expect(r.body.enquiries.length).toBe(2);
    expect(r.body.enquiries[0].rateSnapshot).toBeUndefined();
    expect(r.body.enquiries[0].notes).toBeUndefined();
    const auto = r.body.enquiries.find((e: { type: string }) => e.type === 'AUTO');
    expect(auto.calculation.monthlyEmi).toBe(6166.67); // old vehicle, 24%
    expect(JSON.stringify(auto)).not.toMatch(/interest/i);
  });
  it('another customer cannot open this enquiry', async () => {
    const other = await agentWithCsrf();
    const m = randomMobile();
    const o = await other.agent.post('/api/customer/auth/request-otp').set('X-CSRF-Token', other.csrf).send({ mobile: m });
    await other.agent.post('/api/customer/auth/verify-otp').set('X-CSRF-Token', other.csrf).send({ mobile: m, otp: o.body.devOtp });
    const r = await other.agent.get(`/api/customer/enquiries/${autoRef}`);
    expect(r.status).toBe(404);
    const mine = await other.agent.get('/api/customer/enquiries');
    expect(mine.body.enquiries).toHaveLength(0);
  });
  it('customer session cannot access admin APIs', async () => {
    const r = await customerAgent.get('/api/admin/dashboard');
    expect(r.status).toBe(401);
  });
});

describe('Admin security & enquiry workflow', () => {
  let staff: Agent; let staffCsrf = '';
  let manager: Agent; let managerCsrf = '';

  it('admin APIs reject unauthenticated users', async () => {
    expect((await request(app).get('/api/admin/enquiries')).status).toBe(401);
    expect((await request(app).get('/api/admin/settings/auto')).status).toBe(401);
  });
  it('rejects bad password with a generic message', async () => {
    const s = await agentWithCsrf();
    const r = await s.agent.post('/api/admin/auth/login').set('X-CSRF-Token', s.csrf).send({ identifier: 'staff', password: 'wrong-password1' });
    expect(r.status).toBe(401);
    expect(r.body.error.message).toBe('Invalid username or password');
  });
  it('staff and manager can log in (username or mobile)', async () => {
    const s = await agentWithCsrf(); staff = s.agent; staffCsrf = s.csrf;
    expect((await staff.post('/api/admin/auth/login').set('X-CSRF-Token', staffCsrf).send({ identifier: 'staff', password: 'Staff@12345' })).status).toBe(200);
    const m = await agentWithCsrf(); manager = m.agent; managerCsrf = m.csrf;
    const r = await manager.post('/api/admin/auth/login').set('X-CSRF-Token', managerCsrf).send({ identifier: '9000000002', password: 'Manager@12345' });
    expect(r.status).toBe(200);
    expect(r.body.admin.permissions).toContain('enquiry.approve');
  });
  it('admin sees customer vs system calculation and the difference', async () => {
    const list = await staff.get('/api/admin/enquiries').query({ q: autoRef });
    expect(list.status).toBe(200);
    autoEnquiryId = list.body.items[0].id;
    const d = await staff.get(`/api/admin/enquiries/${autoEnquiryId}`);
    expect(d.status).toBe(200);
    expect(d.body.verification.summary.customerSubmittedAmount).toBe(150000);
    expect(d.body.verification.summary.systemRecalculatedAmount).toBe(100000);
    expect(d.body.verification.summary.differenceCustomerVsSystem).toBe(50000);
    expect(d.body.verification.snapshotIntegrityOk).toBe(true);
    expect(d.body.verification.comparison.find((c: { field: string }) => c.field === 'monthlyEmi').matches).toBe(false);
  });
  it('staff can start review but cannot approve or change rates', async () => {
    const r1 = await staff.post(`/api/admin/enquiries/${autoEnquiryId}/review`).set('X-CSRF-Token', staffCsrf).send({ action: 'START_REVIEW' });
    expect(r1.status).toBe(200);
    expect(r1.body.enquiry.status).toBe('UNDER_REVIEW');
    // An enquiry in the older "under review" step is still found under New, with its EMI and months
    const fresh = (await staff.get('/api/admin/enquiries').query({ q: autoRef, status: 'SUBMITTED' })).body;
    expect(fresh.total).toBe(1); expect(fresh.items[0].monthlyEmi).toBeGreaterThan(0); expect(fresh.items[0].tenureMonths).toBeGreaterThan(0);
    expect((await staff.get('/api/admin/enquiries').query({ q: autoRef, status: 'CONTACT_CUSTOMER' })).body.total).toBe(0);
    const csv = await staff.get('/api/admin/enquiries/export.csv').query({ q: autoRef });
    expect(csv.text).toContain('Loan asked for'); expect(csv.text).toContain('"New"');
    const r2 = await staff.post(`/api/admin/enquiries/${autoEnquiryId}/review`).set('X-CSRF-Token', staffCsrf).send({ action: 'APPROVE', adminVerifiedAmount: 100000 });
    expect(r2.status).toBe(403);
    const r3 = await staff.post('/api/admin/settings/rates').set('X-CSRF-Token', staffCsrf).send({ metal: 'GOLD_22K', ratePerGram: 12000, effectiveDate: '2026-01-01', effectiveTime: '09:00' });
    expect(r3.status).toBe(403);
  });
  it('loan processing cannot start before approval', async () => {
    const r = await manager.patch(`/api/admin/enquiries/${autoEnquiryId}/processing`).set('X-CSRF-Token', managerCsrf).send({ processingStatus: 'DISBURSED' });
    expect(r.status).toBe(409);
  });
  it('approval requires a verified amount and is recorded with approver + audit log', async () => {
    const bad = await manager.post(`/api/admin/enquiries/${autoEnquiryId}/review`).set('X-CSRF-Token', managerCsrf).send({ action: 'APPROVE' });
    expect(bad.status).toBe(400);
    const ok = await manager.post(`/api/admin/enquiries/${autoEnquiryId}/review`).set('X-CSRF-Token', managerCsrf)
      .send({ action: 'APPROVE', adminVerifiedAmount: 98000, adminResponse: 'Approved. Visit branch with KYC.', note: 'Verified income docs' });
    expect(ok.status).toBe(200);
    expect(ok.body.enquiry.status).toBe('APPROVED');
    expect(ok.body.enquiry.processingStatus).toBe('NOT_STARTED'); // approval ≠ disbursement
    const d = await manager.get(`/api/admin/enquiries/${autoEnquiryId}`);
    expect(d.body.enquiry.approvedBy.username).toBe('manager');
    expect(d.body.enquiry.events.map((e: { action: string }) => e.action)).toEqual(['SUBMITTED', 'START_REVIEW', 'APPROVE']);
    expect(d.body.verification.summary.differenceAdminVsSystem).toBe(-2000);
    const audit = await manager.get('/api/admin/audit-logs').query({ entityId: autoEnquiryId, action: 'ENQUIRY_APPROVE' });
    expect(audit.body.items).toHaveLength(1);
    expect(audit.body.items[0].actorName).toBe('Branch Manager');
  });
  it('processing status is tracked separately after approval', async () => {
    const r = await manager.patch(`/api/admin/enquiries/${autoEnquiryId}/processing`).set('X-CSRF-Token', managerCsrf).send({ processingStatus: 'DOCUMENTS_PENDING' });
    expect(r.status).toBe(200);
    expect(r.body.enquiry.status).toBe('APPROVED');
  });
  it('customer sees status + admin response', async () => {
    const r = await customerAgent.get(`/api/customer/enquiries/${autoRef}`);
    expect(r.body.enquiry.status).toBe('APPROVED');
    expect(r.body.enquiry.adminResponse).toMatch(/Approved/);
    expect(r.body.enquiry.approvedAmount).toBe(98000);
  });
});

describe('Rate history & snapshots', () => {
  it('a new published rate changes new calculations but not old enquiries', async () => {
    const m = await agentWithCsrf();
    await m.agent.post('/api/admin/auth/login').set('X-CSRF-Token', m.csrf).send({ identifier: 'admin', password: 'Admin@12345' });
    const before = (await request(app).get('/api/public/rates/current')).body.GOLD_22K.ratePerGram;
    const list = await m.agent.get('/api/admin/enquiries').query({ type: 'GOLD', q: firstMobile });
    const goldId = list.body.items[0].id;
    const d1 = await m.agent.get(`/api/admin/enquiries/${goldId}`);

    const ist = new Date(Date.now() + 330 * 60000 - 60000).toISOString();
    const r = await m.agent.post('/api/admin/settings/rates').set('X-CSRF-Token', m.csrf)
      .send({ metal: 'GOLD_22K', ratePerGram: before + 100, effectiveDate: ist.slice(0, 10), effectiveTime: ist.slice(11, 16), status: 'PUBLISHED', notes: 'test' });
    expect(r.status).toBe(201);
    expect((await request(app).get('/api/public/rates/current')).body.GOLD_22K.ratePerGram).toBe(before + 100);

    const d2 = await m.agent.get(`/api/admin/enquiries/${goldId}`);
    expect(d2.body.verification.systemCalculation.ratePerGram).toBe(before); // frozen
    expect(d2.body.verification.snapshotRecalculation.eligibleLoanAmount).toBe(d1.body.verification.systemCalculation.eligibleLoanAmount);
    expect(d2.body.verification.currentRateRecalculation.ratePerGram).toBe(before + 100);

    // unpublish → public falls back to previous rate
    await m.agent.patch(`/api/admin/settings/rates/${r.body.rate.id}/status`).set('X-CSRF-Token', m.csrf).send({ status: 'UNPUBLISHED' });
    expect((await request(app).get('/api/public/rates/current')).body.GOLD_22K.ratePerGram).toBe(before);
  });
  it('admin can change the old-vehicle rate; submitted enquiries keep theirs', async () => {
    const m = await agentWithCsrf();
    await m.agent.post('/api/admin/auth/login').set('X-CSRF-Token', m.csrf).send({ identifier: 'admin', password: 'Admin@12345' });
    const cats = (await m.agent.get('/api/admin/settings/auto')).body.categories;
    const { id: _id, updatedAt: _u, category: _c, ...body } = cats.find((c: { category: string }) => c.category === 'TWO_WHEELER');
    expect(body.interestRate).toBe(12); expect(body.usedInterestRate).toBe(24);
    const put = (b: object) => m.agent.put('/api/admin/settings/auto/TWO_WHEELER').set('X-CSRF-Token', m.csrf).send(b);
    expect((await put({ ...body, usedInterestRate: '' })).status).toBe(400);
    expect((await put({ ...body, usedInterestRate: null })).status).toBe(400);
    try {
      const ok = await put({ ...body, usedInterestRate: 18 });
      expect(ok.status).toBe(200); expect(ok.body.category.usedInterestRate).toBe(18); expect(ok.body.category.interestRate).toBe(12);
      await calculatorLogin(m);
      const calc = (condition: string) => m.agent.post('/api/public/calculate/auto').set('X-CSRF-Token', m.csrf)
        .send({ category: 'TWO_WHEELER', vehicleCondition: condition, vehiclePrice: 120000, downPayment: 20000, tenureMonths: 24 });
      expect((await calc('USED')).body.result.totalRepayment).toBe(136000);
      expect((await calc('NEW')).body.result.totalRepayment).toBe(124000);
      const d = (await m.agent.get(`/api/admin/enquiries/${autoEnquiryId}`)).body.verification;
      expect(d.systemCalculation.annualInterestRate).toBe(24); // admin still sees the interest
      expect(d.snapshotRecalculation.interestAmount).toBe(48000);
      expect(d.currentRateRecalculation.annualInterestRate).toBe(18);
    } finally { await put(body); }
  });
  it('disabled loan categories cannot be calculated', async () => {
    const m = await agentWithCsrf();
    await m.agent.post('/api/admin/auth/login').set('X-CSRF-Token', m.csrf).send({ identifier: 'admin', password: 'Admin@12345' });
    const cats = (await m.agent.get('/api/admin/settings/auto')).body.categories;
    const hv = cats.find((c: { category: string }) => c.category === 'HEAVY_VEHICLE');
    const { id: _id, updatedAt: _u, category: _c, ...body } = hv;
    await calculatorLogin(m);
    await m.agent.put('/api/admin/settings/auto/HEAVY_VEHICLE').set('X-CSRF-Token', m.csrf).send({ ...body, enabled: false });
    const r = await m.agent.post('/api/public/calculate/auto').set('X-CSRF-Token', m.csrf).send({ category: 'HEAVY_VEHICLE', vehiclePrice: 3000000, downPayment: 700000, tenureMonths: 36 });
    expect(r.status).toBe(409);
    await m.agent.put('/api/admin/settings/auto/HEAVY_VEHICLE').set('X-CSRF-Token', m.csrf).send({ ...body, enabled: true });
  });
});
