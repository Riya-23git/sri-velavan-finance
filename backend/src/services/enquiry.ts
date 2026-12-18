import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db';
import { branches, customers, enquiries, enquiryEvents, type AutoCategory, type MetalType } from '../db/schema';
import { indianMobile, optionalEmail, personName } from '../lib/validators';
import { badRequest } from '../lib/errors';
import { num, round2 } from '../lib/money';
import {
  calculateAuto, calculateGold, customerAutoResult, type AutoConfig, type AutoInput, type AutoResult, type GoldConfig, type GoldInput, type GoldResult,
} from './calculation';
import { loadAutoConfig, loadGoldConfig } from './config';
import { makeReference } from './reference';

export const autoInputSchema = z.object({
  category: z.enum(['TWO_WHEELER', 'FOUR_WHEELER', 'HEAVY_VEHICLE']),
  /** New or old vehicle – decides the rate for categories that have both (two-wheelers). New when not sent. */
  vehicleCondition: z.enum(['NEW', 'USED']).optional(),
  vehiclePrice: z.coerce.number().finite().positive('Vehicle price must be greater than zero').max(1_000_000_000),
  downPayment: z.coerce.number().finite().min(0, 'Down payment cannot be negative').max(1_000_000_000),
  tenureMonths: z.coerce.number().int('Tenure must be in whole months').min(1).max(600),
});
export const goldInputSchema = z.object({
  metal: z.enum(['GOLD_22K', 'SILVER']),
  grossWeight: z.coerce.number().finite().positive('Weight must be greater than zero').max(100_000),
  stoneWeight: z.coerce.number().finite().min(0).max(100_000).optional().default(0),
  purityCode: z.string().trim().max(30).optional(),
  items: z.coerce.number().int().min(1).max(500).optional().default(1),
});

export const enquirySchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('AUTO'), inputs: autoInputSchema }),
  z.object({ type: z.literal('GOLD'), inputs: goldInputSchema, requestedAmount: z.coerce.number().positive().max(1_000_000_000).optional() }),
  z.object({ type: z.literal('GENERAL'), subject: z.string().trim().max(60).optional().default('General enquiry') }),
]).and(z.object({
  name: personName,
  mobile: indianMobile,
  email: optionalEmail,
  branchId: z.string().uuid().optional().nullable(),
  message: z.string().trim().max(1000).optional(),
  customerCalculation: z.record(z.unknown()).optional().nullable()
    .refine((v) => !v || JSON.stringify(v).length < 20_000, 'Calculation payload too large'),
  consent: z.literal(true, { errorMap: () => ({ message: 'Please accept the terms to submit your enquiry' }) }),
}));
export type EnquiryBody = z.infer<typeof enquirySchema>;

export async function runAuto(input: z.infer<typeof autoInputSchema>) {
  const { config } = await loadAutoConfig(input.category as AutoCategory, { condition: input.vehicleCondition ?? 'NEW' });
  const result = calculateAuto(input, config);
  return { config, result };
}
export async function runGold(input: z.infer<typeof goldInputSchema>) {
  const { config } = await loadGoldConfig(input.metal as MetalType);
  const result = calculateGold(input, config);
  return { config, result };
}

/** Re-runs a stored enquiry using its frozen rate snapshot. */
export function recalcFromSnapshot(e: { type: string; inputs: Record<string, unknown>; rateSnapshot: Record<string, unknown> | null }) {
  if (!e.rateSnapshot) return null;
  if (e.type === 'AUTO') return calculateAuto(e.inputs as unknown as AutoInput, e.rateSnapshot as unknown as AutoConfig);
  if (e.type === 'GOLD') return calculateGold(e.inputs as unknown as GoldInput, e.rateSnapshot as unknown as GoldConfig);
  return null;
}

export const primaryAmount = (r: AutoResult | GoldResult | Record<string, unknown> | null | undefined): number | null => {
  if (!r) return null;
  const v = (r as Record<string, unknown>).kind === 'GOLD' || 'eligibleLoanAmount' in r
    ? (r as Record<string, unknown>).eligibleLoanAmount
    : (r as Record<string, unknown>).financeAmount;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const COMPARE_FIELDS: Record<string, [string, string][]> = {
  AUTO: [
    ['vehiclePrice', 'Vehicle price'], ['downPayment', 'Down payment'], ['financeAmount', 'Finance amount'],
    ['annualInterestRate', 'Interest rate (%)'], ['tenureMonths', 'Tenure (months)'], ['interestAmount', 'Interest amount'],
    ['monthlyEmi', 'Monthly EMI'], ['totalRepayment', 'Total repayment'], ['processingFee', 'Processing charges'],
  ],
  GOLD: [
    ['grossWeight', 'Gross weight (g)'], ['ratePerGram', 'Rate per gram'], ['purityPercent', 'Purity (%)'],
    ['estimatedMetalValue', 'Estimated metal value'], ['ltvPercent', 'LTV (%)'], ['eligibleLoanAmount', 'Eligible loan amount'],
    ['processingFee', 'Processing fee'], ['netAmountPayable', 'Amount in hand'],
  ],
};

export function compareCalculations(type: string, customer: Record<string, unknown> | null, system: Record<string, unknown> | null) {
  return (COMPARE_FIELDS[type] || []).map(([field, label]) => {
    const c = customer && customer[field] !== undefined ? num(customer[field], NaN) : NaN;
    const s = system && system[field] !== undefined ? num(system[field], NaN) : NaN;
    const hasBoth = Number.isFinite(c) && Number.isFinite(s);
    return {
      field, label,
      customer: Number.isFinite(c) ? c : null,
      system: Number.isFinite(s) ? s : null,
      difference: hasBoth ? round2(c - s) : null,
      matches: hasBoth ? Math.abs(c - s) < 0.01 : null,
    };
  });
}

export async function createEnquiry(body: EnquiryBody, ctx: { customerId?: string; ip: string }) {
  // Branch must exist & be published
  if (body.branchId) {
    const [b] = await db.select({ id: branches.id, ok: branches.isPublished, active: branches.isActive })
      .from(branches).where(eq(branches.id, body.branchId)).limit(1);
    if (!b || !b.ok || !b.active) throw badRequest('Selected branch is not available');
  }

  let system: AutoResult | GoldResult | null = null;
  let snapshot: AutoConfig | GoldConfig | null = null;
  let category = 'GENERAL';
  let inputs: Record<string, unknown> = {};
  if (body.type === 'AUTO') {
    const r = await runAuto(body.inputs);
    system = r.result; snapshot = r.config; category = body.inputs.category; inputs = body.inputs;
  } else if (body.type === 'GOLD') {
    const r = await runGold(body.inputs);
    system = r.result; snapshot = r.config; category = body.inputs.metal; inputs = body.inputs;
    if (r.result.eligibleLoanAmount <= 0) throw badRequest('Estimated eligible amount is zero. Please check the weight entered.');
  } else {
    inputs = { subject: body.subject };
  }

  const systemAmount = primaryAmount(system);
  const customerClaimed = primaryAmount(body.customerCalculation ?? null);
  let requestedAmount = systemAmount;
  if (body.type === 'GOLD' && body.requestedAmount) {
    if (systemAmount !== null && body.requestedAmount > systemAmount)
      throw badRequest(`Requested amount cannot exceed the estimated eligible amount (₹${systemAmount.toLocaleString('en-IN')})`);
    requestedAmount = round2(body.requestedAmount);
  }
  const difference = customerClaimed !== null && systemAmount !== null ? round2(customerClaimed - systemAmount) : null;

  return db.transaction(async (tx) => {
    // Link to customer record by mobile (created if new; verified on first OTP login)
    let customerId = ctx.customerId;
    if (!customerId) {
      const [existing] = await tx.select().from(customers).where(eq(customers.mobile, body.mobile)).limit(1);
      if (existing) customerId = existing.id;
      else {
        const [c] = await tx.insert(customers).values({ mobile: body.mobile, name: body.name, email: body.email ?? null, preferredBranchId: body.branchId ?? null }).returning();
        customerId = c.id;
      }
    } else {
      await tx.update(customers).set({ name: body.name, updatedAt: new Date() }).where(eq(customers.id, customerId));
    }

    let referenceNo = makeReference(body.type);
    for (let i = 0; i < 5; i++) {
      const [dup] = await tx.select({ id: enquiries.id }).from(enquiries).where(eq(enquiries.referenceNo, referenceNo)).limit(1);
      if (!dup) break;
      referenceNo = makeReference(body.type);
    }

    const [e] = await tx.insert(enquiries).values({
      referenceNo,
      type: body.type,
      category,
      customerId,
      branchId: body.branchId ?? null,
      customerName: body.name,
      mobile: body.mobile,
      email: body.email ?? null,
      message: body.message ?? null,
      inputs,
      customerCalculation: body.customerCalculation ?? null,
      systemCalculation: system as unknown as Record<string, unknown>,
      rateSnapshot: snapshot as unknown as Record<string, unknown>,
      requestedAmount: requestedAmount?.toFixed(2) ?? null,
      systemAmount: systemAmount?.toFixed(2) ?? null,
      calculationDifference: difference?.toFixed(2) ?? null,
    }).returning();

    await tx.insert(enquiryEvents).values({
      enquiryId: e.id, actorType: 'CUSTOMER', actorId: customerId, actorName: body.name,
      action: 'SUBMITTED', toStatus: 'SUBMITTED', details: { ip: ctx.ip.slice(0, 64) },
    });
    return { enquiry: e, system };
  });
}

const str = (v: unknown) => (typeof v === 'string' && v ? v : null);
const int = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** What the customer asked for: the subject of a contact form enquiry, or the vehicle loan's condition, months and EMI */
export const loanInfo = (e: Pick<typeof enquiries.$inferSelect, 'type' | 'inputs' | 'systemCalculation'>) => {
  const i = (e.inputs ?? {}) as Record<string, unknown>; const s = (e.systemCalculation ?? {}) as Record<string, unknown>;
  return {
    subject: e.type === 'GENERAL' ? str(i.subject) : null, vehicleCondition: str(i.vehicleCondition),
    tenureMonths: e.type === 'AUTO' ? int(i.tenureMonths) : null, monthlyEmi: e.type === 'AUTO' ? int(s.monthlyEmi) : null,
  };
};

/** Calculation as shown to customers: vehicle loans without interest details, gold loans unchanged. */
export function customerCalculationView(c: AutoResult | GoldResult | Record<string, unknown> | null) {
  return c && (c as Record<string, unknown>).kind === 'AUTO' ? customerAutoResult(c as AutoResult) : c;
}

/** Shape returned to customers – never includes internal notes, reviewer identity or snapshots. */
export function customerView(e: typeof enquiries.$inferSelect & { branch?: { name: string; phone: string } | null }) {
  return {
    id: e.id,
    referenceNo: e.referenceNo,
    type: e.type,
    category: e.category,
    customerName: e.customerName,
    mobile: e.mobile,
    requestedAmount: e.requestedAmount !== null ? num(e.requestedAmount) : null,
    approvedAmount: e.status === 'APPROVED' || e.status === 'COMPLETED' ? (e.adminVerifiedAmount !== null ? num(e.adminVerifiedAmount) : null) : null,
    status: e.status,
    adminResponse: e.adminResponse,
    calculation: customerCalculationView(e.systemCalculation),
    inputs: e.inputs,
    branch: e.branch ? { name: e.branch.name, phone: e.branch.phone } : null,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
  };
}
