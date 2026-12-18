import { Router } from 'express';
import { asc, count, eq, ne, and } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db';
import { branchPhotos, branches, enquiries, customers } from '../../db/schema';
import { ah } from '../../lib/asyncHandler';
import { num } from '../../lib/money';
import { badRequest, notFound } from '../../lib/errors';
import { pincode, uuidParam } from '../../lib/validators';
import { validate } from '../../middleware/validate';
import { requirePermission } from '../../middleware/auth';
import { deleteImageByUrl, imageUpload, saveImage } from '../../middleware/upload';
import { audit } from '../../services/audit';

export const branchesRouter = Router();

const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 150);

const branchSchema = z.object({
  name: z.string().trim().min(2, 'Branch name is required').max(150),
  address: z.string().trim().min(5, 'Address is required').max(500),
  district: z.string().trim().min(2, 'District is required').max(100),
  state: z.string().trim().min(2).max(100).default('Tamil Nadu'),
  pincode,
  phone: z.string().trim().regex(/^[0-9+\-\s]{8,15}$/, 'Enter a valid contact number'),
  email: z.string().trim().email().max(150).optional().nullable().or(z.literal('').transform(() => null)),
  mapUrl: z.string().trim().url('Enter a valid Google Maps link').max(1000).optional().nullable().or(z.literal('').transform(() => null))
    .refine((u) => !u || /^https:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(u), 'Only Google Maps links are allowed'),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  workingHours: z.string().trim().max(200).optional().nullable(),
  isPublished: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});

const view = (b: typeof branches.$inferSelect & { photos?: (typeof branchPhotos.$inferSelect)[]; enquiryCount?: number }) => ({
  ...b,
  latitude: b.latitude !== null ? num(b.latitude) : null,
  longitude: b.longitude !== null ? num(b.longitude) : null,
  photos: (b.photos ?? []).map((p) => ({ id: p.id, url: p.url, sortOrder: p.sortOrder })),
  enquiryCount: b.enquiryCount,
});

async function uniqueSlug(name: string, exceptId?: string) {
  const base = slugify(name) || 'branch';
  let slug = base;
  for (let i = 2; i < 100; i++) {
    const [d] = await db.select({ id: branches.id }).from(branches).where(exceptId ? and(eq(branches.slug, slug), ne(branches.id, exceptId)) : eq(branches.slug, slug)).limit(1);
    if (!d) return slug;
    slug = `${base}-${i}`;
  }
  return `${base}-${Date.now()}`;
}

branchesRouter.get('/', requirePermission('branch.view'), ah(async (_req, res) => {
  const rows = await db.query.branches.findMany({ orderBy: [asc(branches.sortOrder), asc(branches.name)], with: { photos: { orderBy: [asc(branchPhotos.sortOrder)] } } });
  const counts = await db.select({ id: enquiries.branchId, c: count() }).from(enquiries).groupBy(enquiries.branchId);
  res.json({ branches: rows.map((b) => view({ ...b, enquiryCount: Number(counts.find((c) => c.id === b.id)?.c ?? 0) })) });
}));

branchesRouter.get('/:id', requirePermission('branch.view'), validate(z.object({ id: uuidParam }), 'params'), ah(async (req, res) => {
  const b = await db.query.branches.findFirst({ where: eq(branches.id, req.params.id), with: { photos: { orderBy: [asc(branchPhotos.sortOrder)] } } });
  if (!b) throw notFound('Branch not found');
  res.json({ branch: view(b) });
}));

branchesRouter.post('/', requirePermission('branch.manage'), validate(branchSchema), ah(async (req, res) => {
  const b = req.body as z.infer<typeof branchSchema>;
  const [row] = await db.insert(branches).values({
    ...b, slug: await uniqueSlug(b.name),
    latitude: b.latitude != null ? String(b.latitude) : null, longitude: b.longitude != null ? String(b.longitude) : null,
  }).returning();
  await audit(req, { action: 'BRANCH_CREATED', entity: 'branch', entityId: row.id, details: { name: row.name } });
  res.status(201).json({ branch: view(row) });
}));

branchesRouter.put('/:id', requirePermission('branch.manage'), validate(z.object({ id: uuidParam }), 'params'), validate(branchSchema), ah(async (req, res) => {
  const b = req.body as z.infer<typeof branchSchema>;
  const [before] = await db.select().from(branches).where(eq(branches.id, req.params.id)).limit(1);
  if (!before) throw notFound('Branch not found');
  const [row] = await db.update(branches).set({
    ...b, slug: before.name === b.name ? before.slug : await uniqueSlug(b.name, before.id),
    latitude: b.latitude != null ? String(b.latitude) : null, longitude: b.longitude != null ? String(b.longitude) : null, updatedAt: new Date(),
  }).where(eq(branches.id, before.id)).returning();
  await audit(req, { action: 'BRANCH_UPDATED', entity: 'branch', entityId: row.id, details: { name: row.name } });
  res.json({ branch: view(row) });
}));

branchesRouter.patch('/:id/status', requirePermission('branch.manage'), validate(z.object({ id: uuidParam }), 'params'),
  validate(z.object({ isPublished: z.boolean().optional(), isActive: z.boolean().optional() })), ah(async (req, res) => {
    const [row] = await db.update(branches).set({ ...req.body, updatedAt: new Date() }).where(eq(branches.id, req.params.id)).returning();
    if (!row) throw notFound('Branch not found');
    await audit(req, { action: 'BRANCH_STATUS_CHANGED', entity: 'branch', entityId: row.id, details: req.body });
    res.json({ branch: view(row) });
  }));

/** Hard delete only when no enquiries/customers reference it – otherwise deactivate to preserve history. */
branchesRouter.delete('/:id', requirePermission('branch.manage'), validate(z.object({ id: uuidParam }), 'params'), ah(async (req, res) => {
  const b = await db.query.branches.findFirst({ where: eq(branches.id, req.params.id), with: { photos: true } });
  if (!b) throw notFound('Branch not found');
  const [{ c: enq }] = await db.select({ c: count() }).from(enquiries).where(eq(enquiries.branchId, b.id));
  const [{ c: cus }] = await db.select({ c: count() }).from(customers).where(eq(customers.preferredBranchId, b.id));
  if (Number(enq) > 0 || Number(cus) > 0) {
    await db.update(branches).set({ isActive: false, isPublished: false, updatedAt: new Date() }).where(eq(branches.id, b.id));
    await audit(req, { action: 'BRANCH_DEACTIVATED', entity: 'branch', entityId: b.id, details: { name: b.name, reason: 'has history' } });
    return res.json({ deleted: false, deactivated: true, message: 'Branch has enquiry history, so it was deactivated and hidden instead of deleted.' });
  }
  await db.delete(branches).where(eq(branches.id, b.id));
  await Promise.all(b.photos.map((p) => deleteImageByUrl(p.url)));
  await audit(req, { action: 'BRANCH_DELETED', entity: 'branch', entityId: b.id, details: { name: b.name } });
  res.json({ deleted: true });
}));

branchesRouter.post('/:id/photos', requirePermission('branch.manage'), validate(z.object({ id: uuidParam }), 'params'), imageUpload.single('image'), ah(async (req, res) => {
  const [b] = await db.select().from(branches).where(eq(branches.id, req.params.id)).limit(1);
  if (!b) throw notFound('Branch not found');
  const [{ c }] = await db.select({ c: count() }).from(branchPhotos).where(eq(branchPhotos.branchId, b.id));
  if (Number(c) >= 10) throw badRequest('A branch can have at most 10 photos');
  const url = await saveImage(req.file, 'branches');
  const [p] = await db.insert(branchPhotos).values({ branchId: b.id, url, sortOrder: Number(c) }).returning();
  await audit(req, { action: 'BRANCH_PHOTO_UPLOADED', entity: 'branch', entityId: b.id, details: { url } });
  res.status(201).json({ photo: { id: p.id, url: p.url, sortOrder: p.sortOrder } });
}));

branchesRouter.delete('/:id/photos/:photoId', requirePermission('branch.manage'),
  validate(z.object({ id: uuidParam, photoId: uuidParam }), 'params'), ah(async (req, res) => {
    const [p] = await db.delete(branchPhotos).where(and(eq(branchPhotos.id, req.params.photoId), eq(branchPhotos.branchId, req.params.id))).returning();
    if (!p) throw notFound('Photo not found');
    await deleteImageByUrl(p.url);
    await audit(req, { action: 'BRANCH_PHOTO_DELETED', entity: 'branch', entityId: req.params.id });
    res.json({ ok: true });
  }));
