import { Router } from 'express';
import { and, asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db';
import { autoFinanceSettings, banners, branchPhotos, branches, goldLoanSettings, siteSettings } from '../../db/schema';
import { ah } from '../../lib/asyncHandler';
import { num } from '../../lib/money';
import { notFound, unauthorized } from '../../lib/errors';
import { indianMobile, personName } from '../../lib/validators';
import { validate } from '../../middleware/validate';
import { calcLimiter, calcLoginLimiter, enquiryLimiter } from '../../middleware/rateLimit';
import { clearCalculatorLogin, issueCalculatorLogin, optionalCustomer } from '../../middleware/auth';
import { getCurrentRate } from '../../services/config';
import { findCalculatorLogin, newCalculatorSession, rememberCustomer, saveCalculation, saveSignIn } from '../../services/calculatorLogin';
import { autoInputSchema, createEnquiry, customerCalculationView, enquirySchema, goldInputSchema, runAuto, runGold } from '../../services/enquiry';
import { CONTENT_KEYS, contentWithDefaults } from '../../config/content';
import { audit } from '../../services/audit';

export const publicRouter = Router();

// ─── Serializers (only public-safe fields) ───────────────────────────
/** Interest rates and method are deliberately left out: customers see the EMI, not the rate (admins get them from /admin/settings/auto). */
export const publicAuto = (s: typeof autoFinanceSettings.$inferSelect) => ({
  category: s.category,
  displayName: s.displayName,
  tagline: s.tagline,
  description: s.description,
  enabled: s.enabled,
  /** true = the customer must choose New / Old vehicle */
  hasVehicleCondition: s.usedInterestRate !== null,
  minLoanAmount: num(s.minLoanAmount),
  maxLoanAmount: num(s.maxLoanAmount),
  minTenureMonths: s.minTenureMonths,
  maxTenureMonths: s.maxTenureMonths,
  maxFinancePercent: num(s.maxFinancePercent),
  processingFeeType: s.processingFeeType,
  processingFeeValue: num(s.processingFeeValue),
  otherFees: s.otherFees,
  features: s.features,
  imageUrl: s.imageUrl,
});

export const publicGold = (s: typeof goldLoanSettings.$inferSelect) => ({
  metal: s.metal,
  displayName: s.displayName,
  description: s.description,
  enabled: s.enabled,
  ltvPercent: num(s.ltvPercent),
  purityOptions: s.purityOptions,
  weightDeductionPercent: num(s.weightDeductionPercent),
  deductionPerItem: num(s.deductionPerItem),
  additionalDeductions: s.additionalDeductions,
  processingFeeType: s.processingFeeType,
  processingFeeValue: num(s.processingFeeValue),
  minLoanAmount: num(s.minLoanAmount),
  maxLoanAmount: num(s.maxLoanAmount),
  minWeightGrams: num(s.minWeightGrams),
  maxWeightGrams: num(s.maxWeightGrams),
  roundDownTo: s.roundDownTo,
  interestRateMonthly: s.interestRateMonthly !== null ? num(s.interestRateMonthly) : null,
  maxTenureMonths: s.maxTenureMonths,
  features: s.features,
  valuationNotes: s.valuationNotes,
  imageUrl: s.imageUrl,
});

const publicBranch = (b: typeof branches.$inferSelect & { photos?: { url: string }[] }) => ({
  id: b.id, name: b.name, slug: b.slug, address: b.address, district: b.district, state: b.state, pincode: b.pincode,
  phone: b.phone, email: b.email, mapUrl: b.mapUrl,
  latitude: b.latitude !== null ? num(b.latitude) : null, longitude: b.longitude !== null ? num(b.longitude) : null,
  workingHours: b.workingHours, photos: (b.photos ?? []).map((p) => p.url),
});

async function currentRates() {
  const [g, s] = await Promise.all([getCurrentRate('GOLD_22K'), getCurrentRate('SILVER')]);
  const fmt = (r: Awaited<ReturnType<typeof getCurrentRate>>) => r && ({
    ratePerGram: num(r.ratePerGram), effectiveAt: r.effectiveAt, publishedAt: r.publishedAt, notes: r.notes,
  });
  return { GOLD_22K: fmt(g), SILVER: fmt(s) };
}

// ─── Site content ────────────────────────────────────────────────────
publicRouter.get('/site', ah(async (_req, res) => {
  const [rows, bannerRows, autos, golds, rates] = await Promise.all([
    db.select().from(siteSettings),
    db.select().from(banners).where(eq(banners.isActive, true)).orderBy(asc(banners.sortOrder)),
    db.select().from(autoFinanceSettings),
    db.select().from(goldLoanSettings),
    currentRates(),
  ]);
  const content: Record<string, unknown> = {};
  for (const k of CONTENT_KEYS) content[k] = contentWithDefaults(k, rows.find((r) => r.key === k)?.value);
  res.set('Cache-Control', 'no-store');
  res.json({
    content,
    banners: bannerRows.map((b) => ({ id: b.id, title: b.title, subtitle: b.subtitle, imageUrl: b.imageUrl, ctaLabel: b.ctaLabel, ctaLink: b.ctaLink, placement: b.placement })),
    services: {
      auto: autos.map((a) => ({ category: a.category, displayName: a.displayName, enabled: a.enabled })),
      gold: golds.map((g) => ({ metal: g.metal, displayName: g.displayName, enabled: g.enabled })),
    },
    rates,
  });
}));

// ─── Product configuration ───────────────────────────────────────────
publicRouter.get('/auto-finance', ah(async (_req, res) => {
  const rows = await db.select().from(autoFinanceSettings).where(eq(autoFinanceSettings.enabled, true));
  const order = ['TWO_WHEELER', 'FOUR_WHEELER', 'HEAVY_VEHICLE'];
  res.json({ categories: rows.sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category)).map(publicAuto) });
}));

publicRouter.get('/gold-loan', ah(async (_req, res) => {
  const [rows, rates] = await Promise.all([db.select().from(goldLoanSettings).where(eq(goldLoanSettings.enabled, true)), currentRates()]);
  const order = ['GOLD_22K', 'SILVER'];
  res.json({
    loanTypes: rows.sort((a, b) => order.indexOf(a.metal) - order.indexOf(b.metal))
      .map((s) => ({ ...publicGold(s), currentRate: rates[s.metal] })),
    rates,
  });
}));

publicRouter.get('/rates/current', ah(async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(await currentRates());
}));

// ─── Branches ────────────────────────────────────────────────────────
publicRouter.get('/branches', ah(async (_req, res) => {
  const rows = await db.query.branches.findMany({
    where: and(eq(branches.isPublished, true), eq(branches.isActive, true)),
    orderBy: [asc(branches.sortOrder), asc(branches.name)],
    with: { photos: { orderBy: [asc(branchPhotos.sortOrder)] } },
  });
  res.json({ branches: rows.map(publicBranch) });
}));

publicRouter.get('/branches/:slug', validate(z.object({ slug: z.string().max(160) }), 'params'), ah(async (req, res) => {
  const b = await db.query.branches.findFirst({
    where: and(eq(branches.slug, req.params.slug), eq(branches.isPublished, true), eq(branches.isActive, true)),
    with: { photos: { orderBy: [asc(branchPhotos.sortOrder)] } },
  });
  if (!b) throw notFound('Branch not found');
  res.json({ branch: publicBranch(b) });
}));

// ─── Calculators (server-side, single source of truth) ───────────────
// The EMI is shown only after the visitor gives a name and mobile number, which are saved for the admin with the loan details.
publicRouter.get('/calculator-login', ah(async (req, res) => {
  const who = await findCalculatorLogin(req);
  res.set('Cache-Control', 'no-store');
  res.json({ login: who && { name: who.name, mobile: who.mobile } });
}));

publicRouter.post('/calculator-login', calcLoginLimiter, validate(z.object({ name: personName, mobile: indianMobile, inputs: autoInputSchema.optional() })), ah(async (req, res) => {
  const { name, mobile, inputs } = req.body;
  // Calculate first: nothing is saved while the loan details still need correcting
  const result = inputs ? (await runAuto(inputs)).result : null;
  const who = { sessionId: newCalculatorSession(), name, mobile };
  await rememberCustomer(who);
  if (result) await saveCalculation(who, inputs, result); else await saveSignIn(who);
  issueCalculatorLogin(res, who.sessionId);
  res.status(201).json({ login: { name, mobile }, result: customerCalculationView(result) });
}));

publicRouter.delete('/calculator-login', (_req, res) => { clearCalculatorLogin(res); res.json({ ok: true }); });

/** `save` is sent once the visitor has changed a value, so opening the page again never replaces their figures with the starting values */
publicRouter.post('/calculate/auto', calcLimiter, validate(autoInputSchema.and(z.object({ save: z.boolean().optional() }))), ah(async (req, res) => {
  const { save, ...inputs } = req.body;
  // Loan details are checked before the login, so mistakes are corrected before the visitor is sent to the login page
  const { result } = await runAuto(inputs);
  const who = await findCalculatorLogin(req);
  if (!who) throw unauthorized('Enter your name and mobile number to see the EMI.');
  if (save) await saveCalculation(who, inputs, result);
  res.json({ result: customerCalculationView(result) });
}));

publicRouter.post('/calculate/gold', calcLimiter, validate(goldInputSchema), ah(async (req, res) => {
  const { result } = await runGold(req.body);
  res.json({ result });
}));

// ─── Enquiry submission ──────────────────────────────────────────────
publicRouter.post('/enquiries', enquiryLimiter, optionalCustomer, validate(enquirySchema), ah(async (req, res) => {
  const body = req.body;
  // A logged-in customer can only submit under their own verified number
  if (req.customer) body.mobile = req.customer.mobile;
  const { enquiry, system } = await createEnquiry(body, { customerId: req.customer?.id, ip: req.ip || '' });
  await audit(req, { action: 'ENQUIRY_SUBMITTED', entity: 'enquiry', entityId: enquiry.id, details: { referenceNo: enquiry.referenceNo, type: enquiry.type } });
  res.status(201).json({
    referenceNo: enquiry.referenceNo,
    status: enquiry.status,
    type: enquiry.type,
    category: enquiry.category,
    submittedAt: enquiry.createdAt,
    calculation: customerCalculationView(system),
    message: 'Your enquiry has been submitted successfully. Our team will contact you shortly.',
  });
}));
