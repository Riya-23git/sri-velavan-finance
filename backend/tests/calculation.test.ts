import { describe, expect, it } from 'vitest';
import { calculateAuto, calculateGold, CalculationError, type AutoConfig, type GoldConfig } from '../src/services/calculation';

const auto = (o: Partial<AutoConfig> = {}): AutoConfig => ({
  category: 'TWO_WHEELER', displayName: 'Two Wheeler', interestRate: 12, calculationMethod: 'FLAT',
  minLoanAmount: 10000, maxLoanAmount: 500000, minTenureMonths: 6, maxTenureMonths: 60, maxFinancePercent: 90,
  processingFeeType: 'PERCENT', processingFeeValue: 2, otherFees: [{ label: 'Docs', amount: 500 }], ...o,
});
const gold = (o: Partial<GoldConfig> = {}): GoldConfig => ({
  metal: 'GOLD_22K', displayName: 'Gold 22K', ratePerGram: 11850, rateId: 'r1', rateEffectiveAt: '2026-12-14T04:00:00.000Z',
  ltvPercent: 75, purityOptions: [{ code: '22K', label: '22K', percent: 100 }, { code: '18K', label: '18K', percent: 81.82 }],
  weightDeductionPercent: 2, deductionPerItem: 0, additionalDeductions: [], processingFeeType: 'PERCENT', processingFeeValue: 0.5,
  minLoanAmount: 1000, maxLoanAmount: 2500000, minWeightGrams: 1, maxWeightGrams: 1000, roundDownTo: 100, ...o,
});

describe('Auto finance – flat interest', () => {
  it('computes interest, EMI, totals and charges', () => {
    const r = calculateAuto({ vehiclePrice: 120000, downPayment: 20000, tenureMonths: 24 }, auto());
    expect(r.financeAmount).toBe(100000);
    expect(r.interestAmount).toBe(24000); // 100000 × 12% × 2 years
    expect(r.totalRepayment).toBe(124000);
    expect(r.monthlyEmi).toBe(5166.67);
    expect(r.processingFee).toBe(2000);
    expect(r.otherFeesTotal).toBe(500);
    expect(r.totalCharges).toBe(2500);
    expect(r.yearlySchedule).toHaveLength(2);
    expect(r.yearlySchedule[1].closingBalance).toBe(0);
  });
});

describe('Auto finance – reducing balance', () => {
  it('matches the standard EMI formula', () => {
    const r = calculateAuto({ vehiclePrice: 110000, downPayment: 10000, tenureMonths: 12 }, auto({ calculationMethod: 'REDUCING', maxFinancePercent: 95 }));
    expect(r.monthlyEmi).toBe(8884.88);
    expect(r.totalRepayment).toBe(106618.56);
    expect(r.interestAmount).toBe(6618.56);
    expect(r.yearlySchedule[0].closingBalance).toBeLessThan(1);
  });
  it('handles 0% interest', () => {
    const r = calculateAuto({ vehiclePrice: 120000, downPayment: 0, tenureMonths: 12 }, auto({ calculationMethod: 'REDUCING', interestRate: 0, maxFinancePercent: 100 }));
    expect(r.monthlyEmi).toBe(10000);
    expect(r.interestAmount).toBe(0);
  });
  it('supports fixed processing fee', () => {
    const r = calculateAuto({ vehiclePrice: 120000, downPayment: 20000, tenureMonths: 12 }, auto({ processingFeeType: 'FIXED', processingFeeValue: 999 }));
    expect(r.processingFee).toBe(999);
  });
});

describe('Auto finance – validation from admin limits', () => {
  const expectIssue = (fn: () => unknown, field: string) => {
    try { fn(); throw new Error('expected failure'); } catch (e) {
      expect(e).toBeInstanceOf(CalculationError);
      expect((e as CalculationError).issues.map((i) => i.field)).toContain(field);
    }
  };
  it('enforces minimum down payment', () => expectIssue(() => calculateAuto({ vehiclePrice: 100000, downPayment: 5000, tenureMonths: 12 }, auto()), 'downPayment'));
  it('enforces tenure range', () => expectIssue(() => calculateAuto({ vehiclePrice: 100000, downPayment: 20000, tenureMonths: 72 }, auto()), 'tenureMonths'));
  it('enforces maximum loan', () => expectIssue(() => calculateAuto({ vehiclePrice: 1000000, downPayment: 200000, tenureMonths: 12 }, auto()), 'loanAmount'));
  it('enforces minimum loan', () => expectIssue(() => calculateAuto({ vehiclePrice: 10000, downPayment: 2000, tenureMonths: 12 }, auto()), 'loanAmount'));
});

describe('Gold loan', () => {
  it('applies stone weight, valuation deduction, purity, LTV, rounding and fees', () => {
    const r = calculateGold({ grossWeight: 24, stoneWeight: 0.5, purityCode: '22K', items: 3 }, gold());
    expect(r.netWeight).toBe(23.5);
    expect(r.weightDeduction).toBe(0.47);
    expect(r.assessedWeight).toBe(23.03);
    expect(r.estimatedMetalValue).toBe(272905.5);
    expect(r.grossEligibleAmount).toBe(204679.13);
    expect(r.eligibleLoanAmount).toBe(204600); // rounded down to ₹100
    expect(r.processingFee).toBe(1023);
    expect(r.netAmountPayable).toBe(203577);
    expect(r.eligibleLoanAmount).toBeLessThan(r.estimatedMetalValue); // never the full market value
  });
  it('applies lower purity adjustment', () => {
    const a = calculateGold({ grossWeight: 10, purityCode: '22K' }, gold({ weightDeductionPercent: 0 }));
    const b = calculateGold({ grossWeight: 10, purityCode: '18K' }, gold({ weightDeductionPercent: 0 }));
    expect(b.estimatedMetalValue).toBeCloseTo(a.estimatedMetalValue * 0.8182, 1);
  });
  it('applies per-item and additional deductions and max cap', () => {
    const r = calculateGold({ grossWeight: 10, purityCode: '22K', items: 4 },
      gold({ weightDeductionPercent: 0, deductionPerItem: 100, additionalDeductions: [{ label: 'Insurance', type: 'PERCENT', value: 1 }, { label: 'Testing', type: 'FIXED', value: 250 }] }));
    // 10 × 11850 = 118500 × 75% = 88875; −400 −888.75 −250 = 87336.25 → 87300
    expect(r.totalDeductions).toBe(1538.75);
    expect(r.eligibleLoanAmount).toBe(87300);
    const capped = calculateGold({ grossWeight: 100, purityCode: '22K' }, gold({ maxLoanAmount: 50000 }));
    expect(capped.eligibleLoanAmount).toBe(50000);
    expect(capped.cappedAtMaximum).toBe(true);
  });
  it('rejects invalid input', () => {
    expect(() => calculateGold({ grossWeight: 5, stoneWeight: 6, purityCode: '22K' }, gold())).toThrow(CalculationError);
    expect(() => calculateGold({ grossWeight: 5, purityCode: 'XX' }, gold())).toThrow(CalculationError);
    expect(() => calculateGold({ grossWeight: 5000, purityCode: '22K' }, gold())).toThrow(CalculationError);
  });
  it('is deterministic for a frozen snapshot', () => {
    const cfg = gold();
    const a = calculateGold({ grossWeight: 12.345, purityCode: '22K' }, JSON.parse(JSON.stringify(cfg)));
    const b = calculateGold({ grossWeight: 12.345, purityCode: '22K' }, cfg);
    expect(a).toEqual(b);
  });
});
