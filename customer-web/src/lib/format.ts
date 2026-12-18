export const inr = (n: number | null | undefined, decimals = 0) =>
  n === null || n === undefined || Number.isNaN(n) ? '—'
    : '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
export const inr2 = (n: number | null | undefined) => inr(n, 2);
export const num = (n: number, d = 2) => Number(n).toLocaleString('en-IN', { maximumFractionDigits: d });
export const dateTime = (s: string | Date) =>
  new Date(s).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
export const date = (s: string | Date) =>
  new Date(s).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' });
export const words = (n: number) => {
  if (n >= 1e7) return `${num(n / 1e7)} crore`;
  if (n >= 1e5) return `${num(n / 1e5)} lakh`;
  return '';
};
export const CATEGORY_LABEL: Record<string, string> = {
  TWO_WHEELER: 'Two Wheeler Finance', FOUR_WHEELER: 'Four Wheeler Finance', HEAVY_VEHICLE: 'Heavy Vehicle Finance',
  GOLD_22K: 'Gold Loan – 22K', SILVER: 'Silver Loan', GENERAL: 'General enquiry',
};
export const STATUS_LABEL: Record<string, string> = {
  SUBMITTED: 'Submitted', UNDER_REVIEW: 'Under review', MORE_INFO_REQUESTED: 'More info needed',
  CONTACT_CUSTOMER: 'We will contact you', APPROVED: 'Approved', REJECTED: 'Rejected', COMPLETED: 'Completed',
};

/** What a mobile number box keeps while typing: digits only, at most 10 (a pasted +91 or leading 0 is dropped) */
export const mobileDigits = (raw: string) => raw.replace(/\D/g, '').replace(/^(?:91|0)(?=\d{10}$)/, '').slice(0, 10);
