import { Router } from 'express';
import { and, count, desc, eq, type SQL } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db';
import { autoFinanceSettings, goldLoanSettings, metalRates, adminUsers } from '../../db/schema';
import { ah } from '../../lib/asyncHandler';
import { num } from '../../lib/money';
import { badRequest, notFound } from '../../lib/errors';
import { pagination, uuidParam } from '../../lib/validators';
import { validate } from '../../middleware/validate';
import { requirePermission, } from '../../middleware/auth';
import { imageUpload, saveImage } from '../../middleware/upload';
import { audit } from '../../services/audit';
import { getCurrentRate } from '../../services/config';
import { publicAuto, publicGold } from '../public';

export const settingsRouter = Router();

const pct = (label: string) => z.coerce.number({ invalid_type_error: `${label} must be a number` }).min(0, `${label} cannot be negative`).max(100, `${label} cannot exceed 100%`);
const amount = (label: string) => z.coerce.number({ invalid_type_error: `${label} must be a number` }).min(0, `${label} cannot be negative`).max(1_000_000_000);
const fee = z.object({ label: z.string().trim().min(1).max(60), amount: amount('Fee amount') });

// ═════════ AUTO FINANCE ═════════
const autoSchema = z.object({
  displayName: z.string().trim().min(2).max(100),
  tagline: z.string().trim().max(200).optional().nullable(),
  description: z.string().trim().max(2000).optional().nullable(),
  enabled: z.boolean(),
  interestRate: z.coerce.number().min(0).max(60, 'Interest rate looks too high'),
  usedInterestRate: z.number({ invalid_type_error: 'Enter the old vehicle interest rate' }).min(0).max(60, 'Interest rate looks too high').optional().nullable(),
  calculationMethod: z.enum(['FLAT', 'REDUCING']),
  minLoanAmount: amount('Minimum loan amount'),
  maxLoanAmount: amount('Maximum loan amount'),
  minTenureMonths: z.coerce.number().int().min(1).max(600),
  maxTenureMonths: z.coerce.number().int().min(1).max(600),
  maxFinancePercent: pct('Maximum finance %').refine((v) => v > 0, 'Maximum finance % must be above 0'),
  processingFeeType: z.enum(['PERCENT', 'FIXED']),
  processingFeeValue: amount('Processing fee'),
  otherFees: z.array(fee).max(10).default([]),
  features: z.array(z.string().trim().min(1).max(120)).max(12).default([]),
  imageUrl: z.string().trim().max(500).optional().nullable(),
}).superRefine((v, ctx) => {
  if (v.maxLoanAmount < v.minLoanAmount) ctx.addIssue({ code: 'custom', path: ['maxLoanAmount'], message: 'Maximum loan must be ≥ minimum loan' });
  if (v.maxTenureMonths < v.minTenureMonths) ctx.addIssue({ code: 'custom', path: ['maxTenureMonths'], message: 'Maximum tenure must be ≥ minimum tenure' });
  if (v.processingFeeType === 'PERCENT' && v.processingFeeValue > 100) ctx.addIssue({ code: 'custom', path: ['processingFeeValue'], message: 'Processing fee % cannot exceed 100' });
});

const adminAuto = (s: typeof autoFinanceSettings.$inferSelect) => ({
  id: s.id, ...publicAuto(s),
  interestRate: num(s.interestRate),
  usedInterestRate: s.usedInterestRate !== null ? num(s.usedInterestRate) : null,
  calculationMethod: s.calculationMethod,
  updatedAt: s.updatedAt,
});

settingsRouter.get('/auto', requirePermission('settings.manage'), ah(async (_req, res) => {
  const rows = await db.select().from(autoFinanceSettings);
  const order = ['TWO_WHEELER', 'FOUR_WHEELER', 'HEAVY_VEHICLE'];
  res.json({ categories: rows.sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category)).map(adminAuto) });
}));

settingsRouter.put('/auto/:category', requirePermission('settings.manage'),
  validate(z.object({ category: z.enum(['TWO_WHEELER', 'FOUR_WHEELER', 'HEAVY_VEHICLE']) }), 'params'), validate(autoSchema),
  ah(async (req, res) => {
    const b = req.body as z.infer<typeof autoSchema>;
    const [before] = await db.select().from(autoFinanceSettings).where(eq(autoFinanceSettings.category, req.params.category as never)).limit(1);
    if (!before) throw notFound('Category not found');
    // Categories with separate new / old rates must keep both; the others have a single rate. Left out = unchanged.
    const split = before.usedInterestRate !== null;
    if (split && b.usedInterestRate === null) throw badRequest('Enter the old vehicle interest rate');
    const usedInterestRate = split ? String(b.usedInterestRate ?? before.usedInterestRate) : null;
    const [s] = await db.update(autoFinanceSettings).set({
      ...b,
      interestRate: String(b.interestRate), usedInterestRate, minLoanAmount: String(b.minLoanAmount), maxLoanAmount: String(b.maxLoanAmount),
      maxFinancePercent: String(b.maxFinancePercent), processingFeeValue: String(b.processingFeeValue),
      updatedById: req.admin!.id, updatedAt: new Date(),
    }).where(eq(autoFinanceSettings.id, before.id)).returning();
    await audit(req, { action: 'AUTO_SETTINGS_UPDATED', entity: 'auto_finance_setting', entityId: s.id, details: { category: s.category, before: adminAuto(before), after: adminAuto(s) } });
    res.json({ category: adminAuto(s) });
  }));

// ═════════ GOLD / SILVER LOAN SETTINGS ═════════
const goldSchema = z.object({
  displayName: z.string().trim().min(2).max(100),
  description: z.string().trim().max(2000).optional().nullable(),
  enabled: z.boolean(),
  ltvPercent: pct('Loan eligibility %').refine((v) => v > 0, 'Eligibility % must be above 0'),
  purityOptions: z.array(z.object({
    code: z.string().trim().min(1).max(30).regex(/^[A-Za-z0-9_-]+$/, 'Purity code: letters, numbers, - and _ only'),
    label: z.string().trim().min(1).max(60),
    percent: pct('Purity adjustment %'),
  })).min(1, 'Add at least one purity option').max(10),
  weightDeductionPercent: pct('Weight deduction %'),
  deductionPerItem: amount('Deduction per item'),
  additionalDeductions: z.array(z.object({ label: z.string().trim().min(1).max(60), type: z.enum(['PERCENT', 'FIXED']), value: amount('Deduction') })).max(10).default([]),
  processingFeeType: z.enum(['PERCENT', 'FIXED']),
  processingFeeValue: amount('Processing fee'),
  minLoanAmount: amount('Minimum loan'),
  maxLoanAmount: amount('Maximum loan').refine((v) => v > 0, 'Maximum loan must be above 0'),
  minWeightGrams: z.coerce.number().min(0).max(100000),
  maxWeightGrams: z.coerce.number().min(0.001).max(100000),
  roundDownTo: z.coerce.number().int().min(1).max(100000),
  interestRateMonthly: z.coerce.number().min(0).max(10).optional().nullable(),
  maxTenureMonths: z.coerce.number().int().min(1).max(120).optional().nullable(),
  features: z.array(z.string().trim().min(1).max(120)).max(12).default([]),
  valuationNotes: z.string().trim().max(2000).optional().nullable(),
  imageUrl: z.string().trim().max(500).optional().nullable(),
}).superRefine((v, ctx) => {
  if (v.maxLoanAmount < v.minLoanAmount) ctx.addIssue({ code: 'custom', path: ['maxLoanAmount'], message: 'Maximum loan must be ≥ minimum loan' });
  if (v.maxWeightGrams < v.minWeightGrams) ctx.addIssue({ code: 'custom', path: ['maxWeightGrams'], message: 'Maximum weight must be ≥ minimum weight' });
  const codes = new Set(v.purityOptions.map((p) => p.code));
  if (codes.size !== v.purityOptions.length) ctx.addIssue({ code: 'custom', path: ['purityOptions'], message: 'Purity codes must be unique' });
});

settingsRouter.get('/gold', requirePermission('settings.manage'), ah(async (_req, res) => {
  const rows = await db.select().from(goldLoanSettings);
  const order = ['GOLD_22K', 'SILVER'];
  res.json({ loanTypes: rows.sort((a, b) => order.indexOf(a.metal) - order.indexOf(b.metal)).map((s) => ({ id: s.id, ...publicGold(s), updatedAt: s.updatedAt })) });
}));

settingsRouter.put('/gold/:metal', requirePermission('settings.manage'),
  validate(z.object({ metal: z.enum(['GOLD_22K', 'SILVER']) }), 'params'), validate(goldSchema),
  ah(async (req, res) => {
    const b = req.body as z.infer<typeof goldSchema>;
    const [before] = await db.select().from(goldLoanSettings).where(eq(goldLoanSettings.metal, req.params.metal as never)).limit(1);
    if (!before) throw notFound('Loan type not found');
    const [s] = await db.update(goldLoanSettings).set({
      ...b,
      ltvPercent: String(b.ltvPercent), weightDeductionPercent: String(b.weightDeductionPercent), deductionPerItem: String(b.deductionPerItem),
      processingFeeValue: String(b.processingFeeValue), minLoanAmount: String(b.minLoanAmount), maxLoanAmount: String(b.maxLoanAmount),
      minWeightGrams: String(b.minWeightGrams), maxWeightGrams: String(b.maxWeightGrams),
      interestRateMonthly: b.interestRateMonthly != null ? String(b.interestRateMonthly) : null,
      updatedById: req.admin!.id, updatedAt: new Date(),
    }).where(eq(goldLoanSettings.id, before.id)).returning();
    await audit(req, { action: 'GOLD_SETTINGS_UPDATED', entity: 'gold_loan_setting', entityId: s.id, details: { metal: s.metal, before: publicGold(before), after: publicGold(s) } });
    res.json({ loanType: { id: s.id, ...publicGold(s), updatedAt: s.updatedAt } });
  }));

/** Product image upload (auto category / gold type) */
settingsRouter.post('/image', requirePermission('settings.manage'), imageUpload.single('image'), ah(async (req, res) => {
  const url = await saveImage(req.file, 'loans');
  await audit(req, { action: 'IMAGE_UPLOADED', entity: 'upload', details: { url } });
  res.status(201).json({ url });
}));

// ═════════ DAILY METAL RATES (history kept forever) ═════════
const rateView = (r: typeof metalRates.$inferSelect & { createdByName?: string | null }) => ({
  id: r.id, metal: r.metal, ratePerGram: num(r.ratePerGram), effectiveAt: r.effectiveAt, status: r.status, notes: r.notes,
  publishedAt: r.publishedAt, createdAt: r.createdAt, createdBy: r.createdByName ?? null,
});

settingsRouter.get('/rates', requirePermission('rates.manage'),
  validate(pagination.extend({ metal: z.enum(['GOLD_22K', 'SILVER']).optional(), status: z.enum(['DRAFT', 'PUBLISHED', 'UNPUBLISHED']).optional() }), 'query'),
  ah(async (req, res) => {
    const q = req.query as unknown as { page: number; pageSize: number; metal?: 'GOLD_22K' | 'SILVER'; status?: 'DRAFT' | 'PUBLISHED' | 'UNPUBLISHED' };
    const w: SQL[] = [];
    if (q.metal) w.push(eq(metalRates.metal, q.metal));
    if (q.status) w.push(eq(metalRates.status, q.status));
    const where = w.length ? and(...w) : undefined;
    const [rows, [{ total }], gold, silver] = await Promise.all([
      db.select({ r: metalRates, createdByName: adminUsers.name }).from(metalRates).leftJoin(adminUsers, eq(metalRates.createdById, adminUsers.id))
        .where(where).orderBy(desc(metalRates.effectiveAt), desc(metalRates.createdAt)).limit(q.pageSize).offset((q.page - 1) * q.pageSize),
      db.select({ total: count() }).from(metalRates).where(where),
      getCurrentRate('GOLD_22K'), getCurrentRate('SILVER'),
    ]);
    res.json({
      items: rows.map(({ r, createdByName }) => rateView({ ...r, createdByName })),
      total: Number(total), page: q.page, pageSize: q.pageSize,
      current: { GOLD_22K: gold ? rateView(gold) : null, SILVER: silver ? rateView(silver) : null },
    });
  }));

const rateSchema = z.object({
  metal: z.enum(['GOLD_22K', 'SILVER']),
  ratePerGram: z.coerce.number({ invalid_type_error: 'Rate must be a number' }).positive('Rate must be greater than zero').max(1_000_000),
  effectiveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select effective date'),
  effectiveTime: z.string().regex(/^\d{2}:\d{2}$/, 'Select effective time'),
  status: z.enum(['DRAFT', 'PUBLISHED']).default('PUBLISHED'),
  notes: z.string().trim().max(500).optional().nullable(),
});

settingsRouter.post('/rates', requirePermission('rates.manage'), validate(rateSchema), ah(async (req, res) => {
  const b = req.body as z.infer<typeof rateSchema>;
  const effectiveAt = new Date(`${b.effectiveDate}T${b.effectiveTime}:00+05:30`); // admin enters IST
  if (Number.isNaN(effectiveAt.getTime())) throw badRequest('Invalid effective date/time');
  // Sanity guard against typos (e.g. an extra zero) – compare with current rate
  const current = await getCurrentRate(b.metal);
  if (current) {
    const ratio = b.ratePerGram / num(current.ratePerGram);
    if ((ratio > 1.5 || ratio < 0.5) && !req.query.confirm) {
      throw badRequest(`The new rate differs by more than 50% from the current rate (₹${num(current.ratePerGram)}). Please double-check. Resubmit with confirmation if correct.`, { requiresConfirm: true });
    }
  }
  const now = new Date();
  const [r] = await db.insert(metalRates).values({
    metal: b.metal, ratePerGram: b.ratePerGram.toFixed(2), effectiveAt, status: b.status, notes: b.notes ?? null,
    createdById: req.admin!.id, ...(b.status === 'PUBLISHED' ? { publishedById: req.admin!.id, publishedAt: now } : {}),
  }).returning();
  await audit(req, { action: b.status === 'PUBLISHED' ? 'RATE_PUBLISHED' : 'RATE_DRAFTED', entity: 'metal_rate', entityId: r.id, details: { metal: r.metal, ratePerGram: b.ratePerGram, effectiveAt } });
  res.status(201).json({ rate: rateView({ ...r, createdByName: req.admin!.name }) });
}));

settingsRouter.patch('/rates/:id/status', requirePermission('rates.manage'),
  validate(z.object({ id: uuidParam }), 'params'), validate(z.object({ status: z.enum(['PUBLISHED', 'UNPUBLISHED']) })),
  ah(async (req, res) => {
    const [r0] = await db.select().from(metalRates).where(eq(metalRates.id, req.params.id)).limit(1);
    if (!r0) throw notFound('Rate not found');
    const [r] = await db.update(metalRates).set({
      status: req.body.status, ...(req.body.status === 'PUBLISHED' ? { publishedById: req.admin!.id, publishedAt: new Date() } : {}),
    }).where(eq(metalRates.id, r0.id)).returning();
    await audit(req, { action: req.body.status === 'PUBLISHED' ? 'RATE_PUBLISHED' : 'RATE_UNPUBLISHED', entity: 'metal_rate', entityId: r.id, details: { metal: r.metal, ratePerGram: num(r.ratePerGram) } });
    res.json({ rate: rateView(r) });
  }));
