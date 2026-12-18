import { Router } from 'express';
import { and, desc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db';
import { branches, customers, enquiries } from '../../db/schema';
import { ah } from '../../lib/asyncHandler';
import { indianMobile, personName, optionalEmail } from '../../lib/validators';
import { notFound, badRequest } from '../../lib/errors';
import { validate } from '../../middleware/validate';
import { otpLimiter } from '../../middleware/rateLimit';
import { clearCustomerSession, issueCustomerSession, requireCustomer } from '../../middleware/auth';
import { requestOtp, verifyOtp } from '../../services/otp';
import { customerView } from '../../services/enquiry';
import { audit } from '../../services/audit';
import { env } from '../../config/env';

export const customerRouter = Router();

// ─── OTP authentication ──────────────────────────────────────────────
customerRouter.post('/auth/request-otp', otpLimiter, validate(z.object({ mobile: indianMobile })), ah(async (req, res) => {
  const result = await requestOtp(req.body.mobile, req.ip || '');
  res.json({ message: 'OTP sent to your mobile number', mobileMasked: `******${req.body.mobile.slice(-4)}`, ...result });
}));

customerRouter.post('/auth/verify-otp', otpLimiter, validate(z.object({
  mobile: indianMobile,
  otp: z.string().trim().regex(new RegExp(`^\\d{${env.OTP_LENGTH}}$`), `Enter the ${env.OTP_LENGTH}-digit OTP`),
  name: personName.optional(),
})), ah(async (req, res) => {
  const { mobile, otp, name } = req.body;
  await verifyOtp(mobile, otp);
  let [c] = await db.select().from(customers).where(eq(customers.mobile, mobile)).limit(1);
  if (!c) {
    [c] = await db.insert(customers).values({ mobile, name: name ?? null, isVerified: true, lastLoginAt: new Date() }).returning();
  } else {
    if (!c.isActive) throw badRequest('This account has been disabled. Please contact the branch.');
    [c] = await db.update(customers).set({ isVerified: true, lastLoginAt: new Date(), ...(name && !c.name ? { name } : {}), updatedAt: new Date() })
      .where(eq(customers.id, c.id)).returning();
  }
  issueCustomerSession(res, c);
  req.customer = { id: c.id, mobile: c.mobile, name: c.name };
  await audit(req, { action: 'CUSTOMER_LOGIN', entity: 'customer', entityId: c.id });
  res.json({ customer: { id: c.id, name: c.name, mobile: c.mobile, email: c.email, preferredBranchId: c.preferredBranchId } });
}));

customerRouter.post('/auth/logout', (req, res) => {
  clearCustomerSession(res);
  res.json({ ok: true });
});

// ─── Profile ─────────────────────────────────────────────────────────
customerRouter.get('/me', requireCustomer, ah(async (req, res) => {
  const c = await db.query.customers.findFirst({
    where: eq(customers.id, req.customer!.id),
    with: { preferredBranch: { columns: { id: true, name: true, phone: true } } },
  });
  if (!c) throw notFound();
  res.json({ customer: { id: c.id, name: c.name, mobile: c.mobile, email: c.email, preferredBranchId: c.preferredBranchId, preferredBranch: c.preferredBranch, createdAt: c.createdAt } });
}));

customerRouter.patch('/me', requireCustomer, validate(z.object({
  name: personName.optional(),
  email: optionalEmail,
  preferredBranchId: z.string().uuid().nullable().optional(),
})), ah(async (req, res) => {
  const { name, email, preferredBranchId } = req.body;
  if (preferredBranchId) {
    // Same rule as enquiry submission: the branch must be published AND active
    const [b] = await db.select().from(branches)
      .where(and(eq(branches.id, preferredBranchId), eq(branches.isPublished, true), eq(branches.isActive, true))).limit(1);
    if (!b) throw badRequest('Selected branch is not available');
  }
  const [c] = await db.update(customers).set({
    ...(name !== undefined ? { name } : {}),
    ...(email !== undefined ? { email: email ?? null } : {}),
    ...(preferredBranchId !== undefined ? { preferredBranchId } : {}),
    updatedAt: new Date(),
  }).where(eq(customers.id, req.customer!.id)).returning();
  res.json({ customer: { id: c.id, name: c.name, mobile: c.mobile, email: c.email, preferredBranchId: c.preferredBranchId } });
}));

// ─── My enquiries (strictly scoped to the logged-in customer) ────────
customerRouter.get('/enquiries', requireCustomer, ah(async (req, res) => {
  const rows = await db.query.enquiries.findMany({
    where: eq(enquiries.customerId, req.customer!.id),
    orderBy: [desc(enquiries.createdAt)],
    with: { branch: { columns: { name: true, phone: true } } },
  });
  res.json({ enquiries: rows.map(customerView) });
}));

customerRouter.get('/enquiries/:ref', requireCustomer, validate(z.object({ ref: z.string().max(30) }), 'params'), ah(async (req, res) => {
  const e = await db.query.enquiries.findFirst({
    where: and(eq(enquiries.referenceNo, req.params.ref), eq(enquiries.customerId, req.customer!.id)),
    with: { branch: { columns: { name: true, phone: true } } },
  });
  if (!e) throw notFound('Enquiry not found');
  res.json({ enquiry: customerView(e) });
}));
