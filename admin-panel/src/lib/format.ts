export const inr = (n: number | null | undefined, d = 0) => n == null || Number.isNaN(n) ? '—' : '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
export const inr2 = (n: number | null | undefined) => inr(n, 2);
export const dt = (s: string | Date | null | undefined) => s ? new Date(s).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—';
export const d = (s: string | Date | null | undefined) => s ? new Date(s).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', year: 'numeric' }) : '—';
export const istNow = () => { const t = new Date(Date.now() + 330 * 60000).toISOString(); return { date: t.slice(0, 10), time: t.slice(11, 16) }; };
export const CATEGORY: Record<string, string> = { TWO_WHEELER: 'Two Wheeler', FOUR_WHEELER: 'Four Wheeler', HEAVY_VEHICLE: 'Heavy Vehicle', GOLD_22K: 'Gold 22K', SILVER: 'Silver', GENERAL: 'General' };
export const STATUS: Record<string, string> = { SUBMITTED: 'New', UNDER_REVIEW: 'New', CONTACT_CUSTOMER: 'Called', MORE_INFO_REQUESTED: 'Called', APPROVED: 'Approved', REJECTED: 'Rejected', COMPLETED: 'Completed' };
/** The five statuses to choose from. The API finds the two older ones under New and Called (backend config/enquiryStatus.ts). */
export const STATUS_OPTIONS = ['SUBMITTED', 'CONTACT_CUSTOMER', 'APPROVED', 'REJECTED', 'COMPLETED'];
export const FOLLOW_UP: Record<string, string> = { TO_CALL: 'To call', INTERESTED: 'Interested', NOT_INTERESTED: 'Not interested' };

/** The loan in words: "Gold loan", "Four Wheeler (Old)", or what was chosen on the contact form */
export type Loan = { type: string; category: string | null; subject?: string | null; vehicleCondition?: string | null };
export const loanName = (l: Loan) => l.type === 'GENERAL' ? l.subject || 'General enquiry'
  : l.type === 'GOLD' ? (l.category === 'SILVER' ? 'Silver loan' : 'Gold loan')
    : `${CATEGORY[l.category ?? ''] ?? l.category ?? '—'}${l.vehicleCondition === 'USED' ? ' (Old)' : l.vehicleCondition === 'NEW' ? ' (New)' : ''}`;
export const PROCESSING: Record<string, string> = { NOT_STARTED: 'Not started', DOCUMENTS_PENDING: 'Documents pending', IN_PROCESS: 'In process', SANCTIONED: 'Sanctioned', DISBURSED: 'Disbursed', CLOSED: 'Closed', CANCELLED: 'Cancelled' };

/** What a mobile number box keeps while typing: digits only, at most 10 (a pasted +91 or leading 0 is dropped) */
export const mobileDigits = (raw: string) => raw.replace(/\D/g, '').replace(/^(?:91|0)(?=\d{10}$)/, '').slice(0, 10);
