import { Router } from 'express';
import { asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db';
import { banners, siteSettings } from '../../db/schema';
import { ah } from '../../lib/asyncHandler';
import { badRequest, notFound } from '../../lib/errors';
import { uuidParam } from '../../lib/validators';
import { validate } from '../../middleware/validate';
import { requirePermission } from '../../middleware/auth';
import { deleteImageByUrl, imageUpload, saveImage } from '../../middleware/upload';
import { audit } from '../../services/audit';
import { CONTENT_KEYS, contentSchemas, contentWithDefaults, type ContentKey } from '../../config/content';

export const contentRouter = Router();
contentRouter.use(requirePermission('content.manage'));

contentRouter.get('/', ah(async (_req, res) => {
  const rows = await db.select().from(siteSettings);
  const content: Record<string, unknown> = {};
  for (const k of CONTENT_KEYS) content[k] = contentWithDefaults(k, rows.find((r) => r.key === k)?.value);
  res.json({ content, keys: CONTENT_KEYS });
}));

contentRouter.put('/:key', ah(async (req, res) => {
  const key = req.params.key as ContentKey;
  if (!CONTENT_KEYS.includes(key)) throw notFound('Unknown content section');
  const parsed = contentSchemas[key].safeParse(req.body);
  if (!parsed.success) throw parsed.error;
  const value = parsed.data as Record<string, unknown>;
  await db.insert(siteSettings).values({ key, value, updatedById: req.admin!.id })
    .onConflictDoUpdate({ target: siteSettings.key, set: { value, updatedById: req.admin!.id, updatedAt: new Date() } });
  await audit(req, { action: 'CONTENT_UPDATED', entity: 'site_setting', entityId: key });
  res.json({ key, value });
}));

contentRouter.post('/upload', imageUpload.single('image'), ah(async (req, res) => {
  const url = await saveImage(req.file, 'content');
  await audit(req, { action: 'IMAGE_UPLOADED', entity: 'upload', details: { url } });
  res.status(201).json({ url });
}));

// ─── Promotional banners ─────────────────────────────────────────────
const bannerSchema = z.object({
  title: z.string().trim().min(2).max(150),
  subtitle: z.string().trim().max(400).optional().nullable(),
  imageUrl: z.string().trim().max(500).optional().nullable(),
  ctaLabel: z.string().trim().max(60).optional().nullable(),
  ctaLink: z.string().trim().max(255).optional().nullable()
    .refine((v) => !v || v.startsWith('/') || /^https:\/\//.test(v), 'Link must start with / or https://'),
  placement: z.enum(['HOME_PROMO', 'AUTO', 'GOLD']).default('HOME_PROMO'),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

contentRouter.get('/banners', ah(async (_req, res) => {
  res.json({ banners: await db.select().from(banners).orderBy(asc(banners.sortOrder), asc(banners.createdAt)) });
}));
contentRouter.post('/banners', validate(bannerSchema), ah(async (req, res) => {
  const [b] = await db.insert(banners).values(req.body).returning();
  await audit(req, { action: 'BANNER_CREATED', entity: 'banner', entityId: b.id, details: { title: b.title } });
  res.status(201).json({ banner: b });
}));
contentRouter.put('/banners/:id', validate(z.object({ id: uuidParam }), 'params'), validate(bannerSchema), ah(async (req, res) => {
  const [b] = await db.update(banners).set({ ...req.body, updatedAt: new Date() }).where(eq(banners.id, req.params.id)).returning();
  if (!b) throw notFound('Banner not found');
  await audit(req, { action: 'BANNER_UPDATED', entity: 'banner', entityId: b.id });
  res.json({ banner: b });
}));
contentRouter.delete('/banners/:id', validate(z.object({ id: uuidParam }), 'params'), ah(async (req, res) => {
  const [b] = await db.delete(banners).where(eq(banners.id, req.params.id)).returning();
  if (!b) throw notFound('Banner not found');
  if (b.imageUrl?.includes('/uploads/')) await deleteImageByUrl(b.imageUrl);
  await audit(req, { action: 'BANNER_DELETED', entity: 'banner', entityId: b.id, details: { title: b.title } });
  res.json({ ok: true });
}));
contentRouter.post('/banners/upload', imageUpload.single('image'), ah(async (req, res) => {
  if (!req.file) throw badRequest('Choose an image');
  res.status(201).json({ url: await saveImage(req.file, 'banners') });
}));
