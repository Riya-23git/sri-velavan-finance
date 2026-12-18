export type Step = { label: string; formula?: string; value: number | string; unit?: 'INR' | 'g' | '%' | 'months' | '' };
export type AutoCategory = {
  category: 'TWO_WHEELER' | 'FOUR_WHEELER' | 'HEAVY_VEHICLE'; displayName: string; tagline: string | null; description: string | null;
  /** true = customer chooses New / Old vehicle (the rate behind it is set in Admin and never sent here) */
  hasVehicleCondition: boolean; minLoanAmount: number; maxLoanAmount: number;
  minTenureMonths: number; maxTenureMonths: number; maxFinancePercent: number; processingFeeType: 'PERCENT' | 'FIXED';
  processingFeeValue: number; otherFees: { label: string; amount: number }[]; features: string[]; imageUrl: string | null;
};
export type VehicleCondition = 'NEW' | 'USED';
export type AutoResult = {
  kind: 'AUTO'; category: string; categoryName: string; vehicleCondition?: VehicleCondition; vehiclePrice: number; downPayment: number;
  downPaymentPercent: number; financeAmount: number; tenureMonths: number; monthlyEmi: number;
  totalRepayment: number; processingFee: number; otherFees: { label: string; amount: number }[];
  otherFeesTotal: number; totalCharges: number; totalCostToCustomer: number; steps: Step[];
  yearlySchedule: { year: number; amountPaid: number; closingBalance: number }[];
};
export type RateInfo = { ratePerGram: number; effectiveAt: string; publishedAt: string | null; notes: string | null } | null;
export type GoldType = {
  metal: 'GOLD_22K' | 'SILVER'; displayName: string; description: string | null; ltvPercent: number;
  purityOptions: { code: string; label: string; percent: number }[]; weightDeductionPercent: number; deductionPerItem: number;
  processingFeeType: 'PERCENT' | 'FIXED'; processingFeeValue: number; minLoanAmount: number; maxLoanAmount: number;
  minWeightGrams: number; maxWeightGrams: number; roundDownTo: number; interestRateMonthly: number | null;
  maxTenureMonths: number | null; features: string[]; valuationNotes: string | null; imageUrl: string | null; currentRate: RateInfo;
};
export type GoldResult = {
  kind: 'GOLD'; metal: string; metalName: string; ratePerGram: number; rateEffectiveAt: string; grossWeight: number; stoneWeight: number;
  netWeight: number; weightDeductionPercent: number; weightDeduction: number; assessedWeight: number; purityLabel: string;
  purityPercent: number; items: number; estimatedMetalValue: number; ltvPercent: number; grossEligibleAmount: number;
  deductions: { label: string; amount: number }[]; totalDeductions: number; cappedAtMaximum: boolean; eligibleLoanAmount: number;
  processingFee: number; netAmountPayable: number; belowMinimum: boolean; steps: Step[];
};
export type Branch = {
  id: string; name: string; slug: string; address: string; district: string; state: string; pincode: string; phone: string;
  email: string | null; mapUrl: string | null; latitude: number | null; longitude: number | null; workingHours: string | null; photos: string[];
};
export type SiteContent = {
  hero: { badge: string; headline: string; highlight: string; subtitle: string; primaryCtaLabel: string; secondaryCtaLabel: string; stats: { value: string; label: string }[] };
  contact: { phone: string; altPhone?: string; whatsapp: string; email: string; address: string; workingHours: string; mapUrl?: string };
  about: { title: string; intro: string; story: string; mission: string; vision: string; values: { title: string; text: string }[]; stats: { value: string; label: string }[]; imageUrl?: string };
  services: { autoTitle: string; autoText: string; goldTitle: string; goldText: string };
  whyChoose: { title: string; subtitle: string; items: { icon: string; title: string; text: string }[] };
  howItWorks: { title: string; subtitle: string; steps: { title: string; text: string }[] };
  footer: { tagline: string; copyright: string; regNote: string; socials: { facebook: string; instagram: string; youtube: string } };
  announcement: { enabled: boolean; text: string; link: string };
  policies: { privacy: string; terms: string; disclaimer: string };
};
export type SiteData = {
  content: SiteContent;
  banners: { id: string; title: string; subtitle: string | null; imageUrl: string | null; ctaLabel: string | null; ctaLink: string | null; placement: string }[];
  services: { auto: { category: string; displayName: string; enabled: boolean }[]; gold: { metal: string; displayName: string; enabled: boolean }[] };
  rates: { GOLD_22K: RateInfo; SILVER: RateInfo };
};
export type Customer = { id: string; name: string | null; mobile: string; email: string | null; preferredBranchId: string | null };
export type CustomerEnquiry = {
  id: string; referenceNo: string; type: 'AUTO' | 'GOLD' | 'GENERAL'; category: string; customerName: string; mobile: string;
  requestedAmount: number | null; approvedAmount: number | null; status: string; adminResponse: string | null;
  calculation: (AutoResult | GoldResult) | null; inputs: Record<string, unknown>; branch: { name: string; phone: string } | null;
  createdAt: string; updatedAt: string;
};
