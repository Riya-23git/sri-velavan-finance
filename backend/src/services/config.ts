/** Loads live configuration from the database and converts it into calculation snapshots. */
import { and, desc, eq, lte } from 'drizzle-orm';
import { db } from '../db';
import { autoFinanceSettings, goldLoanSettings, metalRates, type AutoCategory, type MetalType } from '../db/schema';
import { num } from '../lib/money';
import { AppError } from '../lib/errors';
import type { AutoConfig, GoldConfig, VehicleCondition } from './calculation';

export async function getCurrentRate(metal: MetalType) {
  const [row] = await db.select().from(metalRates)
    .where(and(eq(metalRates.metal, metal), eq(metalRates.status, 'PUBLISHED'), lte(metalRates.effectiveAt, new Date())))
    .orderBy(desc(metalRates.effectiveAt), desc(metalRates.createdAt))
    .limit(1);
  return row ?? null;
}

/** Picks the rate for the vehicle: categories with an old-vehicle rate use it for USED, everything else uses the normal rate. */
export function toAutoConfig(s: typeof autoFinanceSettings.$inferSelect, condition: VehicleCondition = 'NEW'): AutoConfig {
  const split = s.usedInterestRate !== null;
  return {
    category: s.category,
    displayName: s.displayName,
    interestRate: num(split && condition === 'USED' ? s.usedInterestRate : s.interestRate),
    ...(split ? { vehicleCondition: condition } : {}),
    calculationMethod: s.calculationMethod,
    minLoanAmount: num(s.minLoanAmount),
    maxLoanAmount: num(s.maxLoanAmount),
    minTenureMonths: s.minTenureMonths,
    maxTenureMonths: s.maxTenureMonths,
    maxFinancePercent: num(s.maxFinancePercent),
    processingFeeType: s.processingFeeType,
    processingFeeValue: num(s.processingFeeValue),
    otherFees: (s.otherFees ?? []).map((f) => ({ label: f.label, amount: num(f.amount) })),
  };
}

export async function loadAutoConfig(category: AutoCategory, { requireEnabled = true, condition = 'NEW' as VehicleCondition } = {}) {
  const [s] = await db.select().from(autoFinanceSettings).where(eq(autoFinanceSettings.category, category)).limit(1);
  if (!s) throw new AppError(404, 'Loan category not found', 'NOT_FOUND');
  if (requireEnabled && !s.enabled) throw new AppError(409, `${s.displayName} is currently not available`, 'CATEGORY_DISABLED');
  return { setting: s, config: toAutoConfig(s, condition) };
}

export function toGoldConfig(s: typeof goldLoanSettings.$inferSelect, rate: typeof metalRates.$inferSelect): GoldConfig {
  return {
    metal: s.metal,
    displayName: s.displayName,
    ratePerGram: num(rate.ratePerGram),
    rateId: rate.id,
    rateEffectiveAt: rate.effectiveAt.toISOString(),
    ltvPercent: num(s.ltvPercent),
    purityOptions: (s.purityOptions ?? []).map((p) => ({ ...p, percent: num(p.percent) })),
    weightDeductionPercent: num(s.weightDeductionPercent),
    deductionPerItem: num(s.deductionPerItem),
    additionalDeductions: (s.additionalDeductions ?? []).map((d) => ({ ...d, value: num(d.value) })),
    processingFeeType: s.processingFeeType,
    processingFeeValue: num(s.processingFeeValue),
    minLoanAmount: num(s.minLoanAmount),
    maxLoanAmount: num(s.maxLoanAmount),
    minWeightGrams: num(s.minWeightGrams),
    maxWeightGrams: num(s.maxWeightGrams),
    roundDownTo: s.roundDownTo,
  };
}

export async function loadGoldConfig(metal: MetalType, { requireEnabled = true } = {}) {
  const [s] = await db.select().from(goldLoanSettings).where(eq(goldLoanSettings.metal, metal)).limit(1);
  if (!s) throw new AppError(404, 'Loan type not found', 'NOT_FOUND');
  if (requireEnabled && !s.enabled) throw new AppError(409, `${s.displayName} is currently not available`, 'CATEGORY_DISABLED');
  const rate = await getCurrentRate(metal);
  if (!rate) throw new AppError(409, `Today's ${metal === 'SILVER' ? 'silver' : 'gold'} rate has not been published yet. Please contact the branch.`, 'RATE_NOT_PUBLISHED');
  return { setting: s, rate, config: toGoldConfig(s, rate) };
}
