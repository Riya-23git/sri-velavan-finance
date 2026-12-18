/**
 * Loan calculation engine – the ONLY place amounts are computed.
 *
 * Pure functions: (customer input, configuration snapshot) → result.
 * The same snapshot stored with an enquiry always reproduces the same numbers,
 * so later rate changes never alter historical enquiries.
 */
import { round2, round3 } from '../lib/money';
import type { Deduction, PurityOption } from '../db/schema';

export type Step = { label: string; formula?: string; value: number | string; unit?: 'INR' | 'g' | '%' | 'months' | '' };
export type CalcIssue = { field: string; message: string };

export class CalculationError extends Error {
  constructor(public issues: CalcIssue[]) {
    super(issues.map((i) => i.message).join('; '));
  }
}

// ═══════════════════════ AUTO FINANCE ═══════════════════════
export type VehicleCondition = 'NEW' | 'USED';
export type AutoConfig = {
  category: string;
  displayName: string;
  interestRate: number; // annual % applied to this calculation (already resolved for new / old vehicle)
  /** Only present for categories with separate new / old vehicle rates */
  vehicleCondition?: VehicleCondition;
  calculationMethod: 'FLAT' | 'REDUCING';
  minLoanAmount: number;
  maxLoanAmount: number;
  minTenureMonths: number;
  maxTenureMonths: number;
  maxFinancePercent: number;
  processingFeeType: 'PERCENT' | 'FIXED';
  processingFeeValue: number;
  otherFees: { label: string; amount: number }[];
};

export type AutoInput = { vehiclePrice: number; downPayment: number; tenureMonths: number };

export type AutoResult = {
  kind: 'AUTO';
  category: string;
  categoryName: string;
  vehicleCondition?: VehicleCondition;
  method: 'FLAT' | 'REDUCING';
  vehiclePrice: number;
  downPayment: number;
  downPaymentPercent: number;
  financeAmount: number;
  annualInterestRate: number;
  tenureMonths: number;
  monthlyEmi: number;
  interestAmount: number;
  totalRepayment: number;
  processingFee: number;
  otherFees: { label: string; amount: number }[];
  otherFeesTotal: number;
  totalCharges: number;
  totalCostToCustomer: number;
  steps: Step[];
  yearlySchedule: { year: number; principalPaid: number; interestPaid: number; closingBalance: number }[];
};

export function calculateAuto(input: AutoInput, cfg: AutoConfig): AutoResult {
  const issues: CalcIssue[] = [];
  const vehiclePrice = round2(input.vehiclePrice);
  const downPayment = round2(input.downPayment);
  const n = Math.trunc(input.tenureMonths);

  if (!(vehiclePrice > 0)) issues.push({ field: 'vehiclePrice', message: 'Vehicle price must be greater than zero' });
  if (downPayment < 0) issues.push({ field: 'downPayment', message: 'Down payment cannot be negative' });
  if (downPayment >= vehiclePrice && vehiclePrice > 0)
    issues.push({ field: 'downPayment', message: 'Down payment must be less than the vehicle price' });
  if (n < cfg.minTenureMonths || n > cfg.maxTenureMonths)
    issues.push({ field: 'tenureMonths', message: `Tenure must be between ${cfg.minTenureMonths} and ${cfg.maxTenureMonths} months` });

  const financeAmount = round2(vehiclePrice - downPayment);
  const maxFinance = round2((vehiclePrice * cfg.maxFinancePercent) / 100);
  if (vehiclePrice > 0 && financeAmount > maxFinance + 0.005) {
    const minDown = round2(vehiclePrice - maxFinance);
    issues.push({ field: 'downPayment', message: `Minimum down payment is ${round2(100 - cfg.maxFinancePercent)}% (₹${minDown.toLocaleString('en-IN')})` });
  }
  if (financeAmount > 0 && financeAmount < cfg.minLoanAmount)
    issues.push({ field: 'loanAmount', message: `Minimum loan amount is ₹${cfg.minLoanAmount.toLocaleString('en-IN')}` });
  if (financeAmount > cfg.maxLoanAmount)
    issues.push({ field: 'loanAmount', message: `Maximum loan amount is ₹${cfg.maxLoanAmount.toLocaleString('en-IN')}` });
  if (issues.length) throw new CalculationError(issues);

  const P = financeAmount;
  const R = cfg.interestRate;
  let emi: number;
  let interest: number;
  const steps: Step[] = [
    ...(cfg.vehicleCondition ? [{ label: 'Vehicle type', value: cfg.vehicleCondition === 'USED' ? 'Old vehicle' : 'New vehicle', unit: '' as const }] : []),
    { label: 'Vehicle price', value: vehiclePrice, unit: 'INR' },
    { label: 'Down payment', value: downPayment, unit: 'INR' },
    { label: 'Finance amount (P)', formula: 'Vehicle price − Down payment', value: P, unit: 'INR' },
    { label: 'Interest rate (annual)', value: R, unit: '%' },
    { label: 'Tenure (n)', value: n, unit: 'months' },
  ];
  const yearlySchedule: AutoResult['yearlySchedule'] = [];

  if (cfg.calculationMethod === 'FLAT') {
    interest = round2(P * (R / 100) * (n / 12));
    emi = round2((P + interest) / n);
    steps.push(
      { label: 'Calculation method', value: 'Flat interest', unit: '' },
      { label: 'Interest amount', formula: 'P × Rate × (n ÷ 12)', value: interest, unit: 'INR' },
      { label: 'Monthly EMI', formula: '(P + Interest) ÷ n', value: emi, unit: 'INR' },
    );
    // Flat: principal & interest spread evenly
    const pPerMonth = P / n; const iPerMonth = interest / n;
    let bal = P;
    for (let y = 1; y <= Math.ceil(n / 12); y++) {
      const months = Math.min(12, n - (y - 1) * 12);
      const pp = round2(pPerMonth * months); const ip = round2(iPerMonth * months);
      bal = round2(Math.max(0, bal - pp));
      yearlySchedule.push({ year: y, principalPaid: pp, interestPaid: ip, closingBalance: bal });
    }
  } else {
    const r = R / 12 / 100;
    if (r === 0) emi = round2(P / n);
    else {
      const f = Math.pow(1 + r, n);
      emi = round2((P * r * f) / (f - 1));
    }
    interest = round2(emi * n - P);
    steps.push(
      { label: 'Calculation method', value: 'Reducing balance', unit: '' },
      { label: 'Monthly rate (r)', formula: 'Annual rate ÷ 12 ÷ 100', value: round3((R / 12)), unit: '%' },
      { label: 'Monthly EMI', formula: 'P × r × (1+r)ⁿ ÷ ((1+r)ⁿ − 1)', value: emi, unit: 'INR' },
      { label: 'Interest amount', formula: '(EMI × n) − P', value: interest, unit: 'INR' },
    );
    let bal = P; let pp = 0; let ip = 0;
    for (let m = 1; m <= n; m++) {
      const im = bal * r; const pm = Math.min(bal, emi - im);
      bal -= pm; pp += pm; ip += im;
      if (m % 12 === 0 || m === n) {
        yearlySchedule.push({ year: Math.ceil(m / 12), principalPaid: round2(pp), interestPaid: round2(ip), closingBalance: round2(Math.max(0, bal)) });
        pp = 0; ip = 0;
      }
    }
  }

  // Flat: repayment is exactly P + interest. Reducing: EMI × n (interest already derived from it).
  const totalRepayment = cfg.calculationMethod === 'FLAT' ? round2(P + interest) : round2(emi * n);
  const processingFee = round2(cfg.processingFeeType === 'PERCENT' ? (P * cfg.processingFeeValue) / 100 : cfg.processingFeeValue);
  const otherFees = (cfg.otherFees || []).map((f) => ({ label: f.label, amount: round2(f.amount) }));
  const otherFeesTotal = round2(otherFees.reduce((s, f) => s + f.amount, 0));
  const totalCharges = round2(processingFee + otherFeesTotal);

  steps.push(
    { label: 'Total repayment', formula: cfg.calculationMethod === 'FLAT' ? 'P + Interest' : 'EMI × n', value: totalRepayment, unit: 'INR' },
    {
      label: 'Processing charges',
      formula: cfg.processingFeeType === 'PERCENT' ? `${cfg.processingFeeValue}% of P` : 'Fixed',
      value: processingFee, unit: 'INR',
    },
    ...otherFees.map((f) => ({ label: f.label, value: f.amount, unit: 'INR' as const })),
  );

  return {
    kind: 'AUTO',
    category: cfg.category,
    categoryName: cfg.displayName,
    ...(cfg.vehicleCondition ? { vehicleCondition: cfg.vehicleCondition } : {}),
    method: cfg.calculationMethod,
    vehiclePrice, downPayment,
    downPaymentPercent: round2((downPayment / vehiclePrice) * 100),
    financeAmount: P,
    annualInterestRate: R,
    tenureMonths: n,
    monthlyEmi: emi,
    interestAmount: interest,
    totalRepayment,
    processingFee,
    otherFees,
    otherFeesTotal,
    totalCharges,
    totalCostToCustomer: round2(totalRepayment + totalCharges),
    steps,
    yearlySchedule,
  };
}

/** Breakdown rows that reveal the interest rate or amount */
const INTEREST_STEPS = new Set(['Interest rate (annual)', 'Calculation method', 'Monthly rate (r)', 'Interest amount']);

/**
 * What customers may see of an auto calculation: no interest rate, method or interest amount.
 * Applied to every customer-facing response (also to calculations stored before this rule existed).
 */
export function customerAutoResult(r: AutoResult) {
  const { annualInterestRate: _rate, interestAmount: _interest, method: _method, steps, yearlySchedule, ...rest } = r;
  return {
    ...rest,
    steps: (steps ?? []).filter((s) => !INTEREST_STEPS.has(s.label))
      .map((s) => (s.label === 'Monthly EMI' || s.label === 'Total repayment' ? { label: s.label, value: s.value, unit: s.unit } : s)),
    yearlySchedule: (yearlySchedule ?? []).map((y) => ({ year: y.year, amountPaid: round2(y.principalPaid + y.interestPaid), closingBalance: y.closingBalance })),
  };
}

// ═══════════════════════ GOLD / SILVER LOAN ═══════════════════════
export type GoldConfig = {
  metal: 'GOLD_22K' | 'SILVER';
  displayName: string;
  ratePerGram: number;
  rateId: string;
  rateEffectiveAt: string;
  ltvPercent: number;
  purityOptions: PurityOption[];
  weightDeductionPercent: number;
  deductionPerItem: number;
  additionalDeductions: Deduction[];
  processingFeeType: 'PERCENT' | 'FIXED';
  processingFeeValue: number;
  minLoanAmount: number;
  maxLoanAmount: number;
  minWeightGrams: number;
  maxWeightGrams: number;
  roundDownTo: number;
};

export type GoldInput = { grossWeight: number; stoneWeight?: number; purityCode?: string; items?: number };

export type GoldResult = {
  kind: 'GOLD';
  metal: 'GOLD_22K' | 'SILVER';
  metalName: string;
  ratePerGram: number;
  rateEffectiveAt: string;
  grossWeight: number;
  stoneWeight: number;
  netWeight: number;
  weightDeductionPercent: number;
  weightDeduction: number;
  assessedWeight: number;
  purityCode: string;
  purityLabel: string;
  purityPercent: number;
  items: number;
  estimatedMetalValue: number;
  ltvPercent: number;
  grossEligibleAmount: number;
  deductions: { label: string; amount: number }[];
  totalDeductions: number;
  cappedAtMaximum: boolean;
  eligibleLoanAmount: number;
  processingFee: number;
  netAmountPayable: number;
  belowMinimum: boolean;
  steps: Step[];
};

export function calculateGold(input: GoldInput, cfg: GoldConfig): GoldResult {
  const issues: CalcIssue[] = [];
  const gross = round3(input.grossWeight);
  const stone = round3(input.stoneWeight ?? 0);
  const items = Math.max(1, Math.trunc(input.items ?? 1));

  if (!(gross > 0)) issues.push({ field: 'grossWeight', message: 'Weight must be greater than zero' });
  if (gross < cfg.minWeightGrams) issues.push({ field: 'grossWeight', message: `Minimum weight is ${cfg.minWeightGrams} g` });
  if (gross > cfg.maxWeightGrams) issues.push({ field: 'grossWeight', message: `Maximum weight per enquiry is ${cfg.maxWeightGrams} g` });
  if (stone < 0) issues.push({ field: 'stoneWeight', message: 'Stone weight cannot be negative' });
  if (stone >= gross && gross > 0) issues.push({ field: 'stoneWeight', message: 'Stone weight must be less than gross weight' });
  if (items > 500) issues.push({ field: 'items', message: 'Number of items looks too high' });

  const options = cfg.purityOptions?.length ? cfg.purityOptions : [{ code: 'STD', label: 'Standard', percent: 100 }];
  const purity = options.find((o) => o.code === input.purityCode) ?? (input.purityCode ? undefined : options[0]);
  if (!purity) issues.push({ field: 'purityCode', message: 'Select a valid purity' });
  if (!(cfg.ratePerGram > 0)) issues.push({ field: 'rate', message: 'Rate is not available. Please try again later.' });
  if (issues.length) throw new CalculationError(issues);
  const p = purity!;

  const netWeight = round3(gross - stone);
  const weightDeduction = round3((netWeight * cfg.weightDeductionPercent) / 100);
  const assessedWeight = round3(netWeight - weightDeduction);
  const metalValue = round2(assessedWeight * cfg.ratePerGram * (p.percent / 100));
  const grossEligible = round2((metalValue * cfg.ltvPercent) / 100);

  const deductions: { label: string; amount: number }[] = [];
  if (cfg.deductionPerItem > 0) deductions.push({ label: `Per-item deduction (${items} × ₹${cfg.deductionPerItem})`, amount: round2(cfg.deductionPerItem * items) });
  for (const d of cfg.additionalDeductions || []) {
    const amt = d.type === 'PERCENT' ? round2((grossEligible * d.value) / 100) : round2(d.value);
    if (amt > 0) deductions.push({ label: d.type === 'PERCENT' ? `${d.label} (${d.value}%)` : d.label, amount: amt });
  }
  const totalDeductions = round2(deductions.reduce((s, d) => s + d.amount, 0));
  let eligible = Math.max(0, round2(grossEligible - totalDeductions));
  let capped = false;
  if (eligible > cfg.maxLoanAmount) { eligible = cfg.maxLoanAmount; capped = true; }
  const step = cfg.roundDownTo > 0 ? cfg.roundDownTo : 1;
  eligible = Math.floor(eligible / step) * step;
  const belowMinimum = eligible < cfg.minLoanAmount;

  const processingFee = round2(cfg.processingFeeType === 'PERCENT' ? (eligible * cfg.processingFeeValue) / 100 : (eligible > 0 ? cfg.processingFeeValue : 0));
  const netAmountPayable = Math.max(0, round2(eligible - processingFee));

  const steps: Step[] = [
    { label: 'Gross weight', value: gross, unit: 'g' },
    ...(stone > 0 ? [{ label: 'Less: stone / non-metal weight', value: stone, unit: 'g' as const }] : []),
    { label: 'Net weight', formula: 'Gross − Stone', value: netWeight, unit: 'g' },
    ...(cfg.weightDeductionPercent > 0
      ? [{ label: `Valuation weight deduction (${cfg.weightDeductionPercent}%)`, value: weightDeduction, unit: 'g' as const }]
      : []),
    { label: 'Assessed weight', value: assessedWeight, unit: 'g' },
    { label: `Applicable rate per gram`, value: cfg.ratePerGram, unit: 'INR' },
    { label: `Purity adjustment – ${p.label}`, value: p.percent, unit: '%' },
    { label: 'Estimated metal value', formula: 'Assessed weight × Rate × Purity %', value: metalValue, unit: 'INR' },
    { label: 'Loan-to-value (LTV)', value: cfg.ltvPercent, unit: '%' },
    { label: 'Eligible amount before deductions', formula: 'Metal value × LTV %', value: grossEligible, unit: 'INR' },
    ...deductions.map((d) => ({ label: `Less: ${d.label}`, value: d.amount, unit: 'INR' as const })),
    ...(capped ? [{ label: 'Capped at maximum loan amount', value: cfg.maxLoanAmount, unit: 'INR' as const }] : []),
    { label: `Estimated eligible loan (rounded down to ₹${step})`, value: eligible, unit: 'INR' },
    { label: 'Processing fee', formula: cfg.processingFeeType === 'PERCENT' ? `${cfg.processingFeeValue}% of loan` : 'Fixed', value: processingFee, unit: 'INR' },
    { label: 'Estimated amount in hand', value: netAmountPayable, unit: 'INR' },
  ];

  return {
    kind: 'GOLD',
    metal: cfg.metal,
    metalName: cfg.displayName,
    ratePerGram: cfg.ratePerGram,
    rateEffectiveAt: cfg.rateEffectiveAt,
    grossWeight: gross,
    stoneWeight: stone,
    netWeight,
    weightDeductionPercent: cfg.weightDeductionPercent,
    weightDeduction,
    assessedWeight,
    purityCode: p.code,
    purityLabel: p.label,
    purityPercent: p.percent,
    items,
    estimatedMetalValue: metalValue,
    ltvPercent: cfg.ltvPercent,
    grossEligibleAmount: grossEligible,
    deductions,
    totalDeductions,
    cappedAtMaximum: capped,
    eligibleLoanAmount: eligible,
    processingFee,
    netAmountPayable,
    belowMinimum,
    steps,
  };
}
