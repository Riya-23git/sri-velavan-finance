import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { and, asc, count, desc, eq, gte, lte, ne, type SQL } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db';
import { adminUsers, auditLogs } from '../../db/schema';
import { ah } from '../../lib/asyncHandler';
import { badRequest, conflict, notFound } from '../../lib/errors';
import { indianMobile, pagination, uuidParam } from '../../lib/validators';
import { validate } from '../../middleware/validate';
import { issueAdminSession, requirePermission } from '../../middleware/auth';
import { audit } from '../../services/audit';
import { strongPassword } from './auth';

export const usersRouter = Router();
export const auditRouter = Router();

const view = (a: typeof adminUsers.$inferSelect) => ({
  id: a.id, name: a.name, username: a.username, mobile: a.mobile, role: a.role, isActive: a.isActive, lastLoginAt: a.lastLoginAt, createdAt: a.createdAt,
});
const base = {
  name: z.string().trim().min(2).max(120),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,60}$/, 'Username: 3-60 letters, numbers, dot, dash or underscore'),
  mobile: indianMobile.optional().nullable().or(z.literal('').transform(() => null)),
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'STAFF']),
  isActive: z.boolean().default(true),
};

usersRouter.use(requirePermission('users.manage'));

usersRouter.get('/', ah(async (_req, res) => {
  res.json({ users: (await db.select().from(adminUsers).orderBy(asc(adminUsers.name))).map(view) });
}));

usersRouter.post('/', validate(z.object({ ...base, password: strongPassword })), ah(async (req, res) => {
  const { password, ...rest } = req.body;
  const [dup] = await db.select({ id: adminUsers.id }).from(adminUsers).where(eq(adminUsers.username, rest.username)).limit(1);
  if (dup) throw conflict('Username already exists');
  if (rest.mobile) {
    const [dupM] = await db.select({ id: adminUsers.id }).from(adminUsers).where(eq(adminUsers.mobile, rest.mobile)).limit(1);
    if (dupM) throw conflict('Mobile number already used by another admin');
  }
  const [u] = await db.insert(adminUsers).values({ ...rest, passwordHash: await bcrypt.hash(password, 12) }).returning();
  await audit(req, { action: 'ADMIN_USER_CREATED', entity: 'admin_user', entityId: u.id, details: { username: u.username, role: u.role } });
  res.status(201).json({ user: view(u) });
}));

usersRouter.put('/:id', validate(z.object({ id: uuidParam }), 'params'), validate(z.object({ ...base, password: strongPassword.optional().or(z.literal('').transform(() => undefined)) })), ah(async (req, res) => {
  const { password, ...rest } = req.body;
  const [before] = await db.select().from(adminUsers).where(eq(adminUsers.id, req.params.id)).limit(1);
  if (!before) throw notFound('User not found');
  // Unique columns: return a clear 409 instead of letting the database constraint surface as a 500
  if (rest.username !== before.username) {
    const [dup] = await db.select({ id: adminUsers.id }).from(adminUsers).where(and(eq(adminUsers.username, rest.username), ne(adminUsers.id, before.id))).limit(1);
    if (dup) throw conflict('Username already exists');
  }
  if (rest.mobile && rest.mobile !== before.mobile) {
    const [dupM] = await db.select({ id: adminUsers.id }).from(adminUsers).where(and(eq(adminUsers.mobile, rest.mobile), ne(adminUsers.id, before.id))).limit(1);
    if (dupM) throw conflict('Mobile number already used by another admin');
  }
  if (before.id === req.admin!.id && (rest.role !== 'SUPER_ADMIN' || !rest.isActive))
    throw badRequest('You cannot remove your own super admin access or deactivate yourself');
  if (before.role === 'SUPER_ADMIN' && (rest.role !== 'SUPER_ADMIN' || !rest.isActive)) {
    const [{ c }] = await db.select({ c: count() }).from(adminUsers).where(and(eq(adminUsers.role, 'SUPER_ADMIN'), eq(adminUsers.isActive, true)));
    if (Number(c) <= 1) throw badRequest('At least one active super admin is required');
  }
  const changesAccess = password || rest.role !== before.role || rest.isActive !== before.isActive;
  const [u] = await db.update(adminUsers).set({
    ...rest, ...(password ? { passwordHash: await bcrypt.hash(password, 12) } : {}),
    ...(changesAccess ? { tokenVersion: before.tokenVersion + 1 } : {}), updatedAt: new Date(),
  }).where(eq(adminUsers.id, before.id)).returning();
  // Editing yourself bumps tokenVersion (other sessions are signed out) – re-issue this session so you stay signed in
  if (changesAccess && u.id === req.admin!.id) issueAdminSession(res, u);
  await audit(req, { action: 'ADMIN_USER_UPDATED', entity: 'admin_user', entityId: u.id, details: { username: u.username, role: u.role, isActive: u.isActive, passwordReset: !!password } });
  res.json({ user: view(u) });
}));

auditRouter.get('/', requirePermission('audit.view'), validate(pagination.extend({
  entity: z.string().max(60).optional(), action: z.string().max(80).optional(), entityId: z.string().max(64).optional(),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(), to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
}), 'query'), ah(async (req, res) => {
  const q = req.query as unknown as { page: number; pageSize: number; entity?: string; action?: string; entityId?: string; from?: string; to?: string };
  const w: SQL[] = [];
  if (q.entity) w.push(eq(auditLogs.entity, q.entity));
  if (q.action) w.push(eq(auditLogs.action, q.action));
  if (q.entityId) w.push(eq(auditLogs.entityId, q.entityId));
  if (q.from) w.push(gte(auditLogs.createdAt, new Date(`${q.from}T00:00:00+05:30`)));
  if (q.to) w.push(lte(auditLogs.createdAt, new Date(`${q.to}T23:59:59.999+05:30`)));
  const where = w.length ? and(...w) : undefined;
  const [items, [{ total }]] = await Promise.all([
    db.select().from(auditLogs).where(where).orderBy(desc(auditLogs.createdAt)).limit(q.pageSize).offset((q.page - 1) * q.pageSize),
    db.select({ total: count() }).from(auditLogs).where(where),
  ]);
  res.json({ items, total: Number(total), page: q.page, pageSize: q.pageSize });
}));
