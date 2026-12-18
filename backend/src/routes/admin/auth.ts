import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { eq, or } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db';
import { adminUsers } from '../../db/schema';
import { ah } from '../../lib/asyncHandler';
import { AppError, badRequest, unauthorized } from '../../lib/errors';
import { normalizeMobile } from '../../lib/validators';
import { validate } from '../../middleware/validate';
import { loginLimiter } from '../../middleware/rateLimit';
import { clearAdminSession, issueAdminSession, requireAdmin } from '../../middleware/auth';
import { permissionsFor } from '../../config/permissions';
import { audit } from '../../services/audit';

export const adminAuthRouter = Router();
const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

export const strongPassword = z.string().min(8, 'Password must be at least 8 characters').max(100)
  .regex(/[A-Za-z]/, 'Password must contain a letter').regex(/\d/, 'Password must contain a number');

const view = (a: typeof adminUsers.$inferSelect) => ({
  id: a.id, name: a.name, username: a.username, mobile: a.mobile, role: a.role, permissions: permissionsFor(a.role), lastLoginAt: a.lastLoginAt,
});

adminAuthRouter.post('/login', loginLimiter, validate(z.object({
  identifier: z.string().trim().min(3, 'Enter username or mobile number').max(60),
  password: z.string().min(1, 'Enter password').max(100),
})), ah(async (req, res) => {
  const { identifier, password } = req.body;
  const mobile = normalizeMobile(identifier);
  const [a] = await db.select().from(adminUsers)
    .where(or(eq(adminUsers.username, identifier.toLowerCase()), /^[6-9]\d{9}$/.test(mobile) ? eq(adminUsers.mobile, mobile) : undefined))
    .limit(1);
  // Same response for unknown user & wrong password (no user enumeration)
  const generic = unauthorized('Invalid username or password');
  if (!a || !a.isActive) { await bcrypt.compare(password, '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva'); throw generic; }
  if (a.lockedUntil && a.lockedUntil.getTime() > Date.now()) {
    throw new AppError(423, `Account locked due to failed attempts. Try again after ${a.lockedUntil.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' })}.`, 'LOCKED');
  }
  const ok = await bcrypt.compare(password, a.passwordHash);
  if (!ok) {
    const failed = a.failedLogins + 1;
    await db.update(adminUsers).set({
      failedLogins: failed >= MAX_FAILED ? 0 : failed,
      lockedUntil: failed >= MAX_FAILED ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null,
    }).where(eq(adminUsers.id, a.id));
    req.admin = { id: a.id, name: a.name, username: a.username, role: a.role };
    await audit(req, { action: 'ADMIN_LOGIN_FAILED', entity: 'admin_user', entityId: a.id });
    throw generic;
  }
  const [u] = await db.update(adminUsers).set({ failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() }).where(eq(adminUsers.id, a.id)).returning();
  issueAdminSession(res, u);
  req.admin = { id: u.id, name: u.name, username: u.username, role: u.role };
  await audit(req, { action: 'ADMIN_LOGIN', entity: 'admin_user', entityId: u.id });
  res.json({ admin: view(u) });
}));

adminAuthRouter.post('/logout', requireAdmin, ah(async (req, res) => {
  await audit(req, { action: 'ADMIN_LOGOUT', entity: 'admin_user', entityId: req.admin!.id });
  clearAdminSession(res);
  res.json({ ok: true });
}));

adminAuthRouter.get('/me', requireAdmin, ah(async (req, res) => {
  const [a] = await db.select().from(adminUsers).where(eq(adminUsers.id, req.admin!.id)).limit(1);
  res.json({ admin: view(a) });
}));

adminAuthRouter.post('/change-password', requireAdmin, validate(z.object({
  currentPassword: z.string().min(1).max(100),
  newPassword: strongPassword,
})), ah(async (req, res) => {
  const [a] = await db.select().from(adminUsers).where(eq(adminUsers.id, req.admin!.id)).limit(1);
  if (!(await bcrypt.compare(req.body.currentPassword, a.passwordHash))) throw badRequest('Current password is incorrect');
  const [u] = await db.update(adminUsers).set({
    passwordHash: await bcrypt.hash(req.body.newPassword, 12), tokenVersion: a.tokenVersion + 1, updatedAt: new Date(),
  }).where(eq(adminUsers.id, a.id)).returning();
  issueAdminSession(res, u); // keep this session, invalidate all others
  await audit(req, { action: 'ADMIN_PASSWORD_CHANGED', entity: 'admin_user', entityId: a.id });
  res.json({ ok: true });
}));
