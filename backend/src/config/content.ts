/** Editable website content blocks – schema (validation) + default values used by the seed. */
import { z } from 'zod';

const s = (max = 300) => z.string().trim().max(max);
const stat = z.object({ value: s(20), label: s(60) });

export const contentSchemas = {
  hero: z.object({
    badge: s(80), headline: s(120), highlight: s(80), subtitle: s(400),
    primaryCtaLabel: s(40), secondaryCtaLabel: s(40), stats: z.array(stat).max(4),
  }),
  contact: z.object({
    phone: s(20), altPhone: s(20).optional().default(''), whatsapp: s(20), email: s(150),
    address: s(400), workingHours: s(120), mapUrl: s(500).optional().default(''),
  }),
  about: z.object({
    title: s(120), intro: s(600), story: s(3000), mission: s(600), vision: s(600),
    values: z.array(z.object({ title: s(60), text: s(300) })).max(8), stats: z.array(stat).max(4),
    imageUrl: s(500).optional().default(''),
  }),
  services: z.object({ autoTitle: s(80), autoText: s(300), goldTitle: s(80), goldText: s(300) }),
  whyChoose: z.object({
    title: s(120), subtitle: s(300), items: z.array(z.object({ icon: s(30), title: s(80), text: s(300) })).max(8),
  }),
  howItWorks: z.object({ title: s(120), subtitle: s(300), steps: z.array(z.object({ title: s(80), text: s(300) })).max(6) }),
  footer: z.object({
    tagline: s(300), copyright: s(150), regNote: s(300),
    socials: z.object({ facebook: s(300), instagram: s(300), youtube: s(300) }),
  }),
  announcement: z.object({ enabled: z.boolean(), text: s(200), link: s(200) }),
  policies: z.object({ privacy: s(10000), terms: s(10000), disclaimer: s(2000) }),
} as const;

export type ContentKey = keyof typeof contentSchemas;
export const CONTENT_KEYS = Object.keys(contentSchemas) as ContentKey[];

export const defaultContent: { [K in ContentKey]: z.infer<(typeof contentSchemas)[K]> } = {
  hero: {
    badge: 'Trusted by families across Tamil Nadu',
    headline: 'Your Financial Needs,',
    highlight: 'Our Trusted Support.',
    subtitle: 'Fast, transparent vehicle finance for two-wheelers, cars and heavy vehicles – and instant gold & silver loans at today\'s published rates. Simple paperwork, honest calculations, friendly branches near you.',
    primaryCtaLabel: 'Explore Auto Finance',
    secondaryCtaLabel: 'Calculate Gold Loan',
    stats: [
      { value: '25+', label: 'Years of trust' },
      { value: '50,000+', label: 'Happy customers' },
      { value: '30 min', label: 'Gold loan processing' },
    ],
  },
  contact: {
    phone: '+91 90805 38404', altPhone: '+91 97916 64466', whatsapp: '919080538404',
    email: 'care@srivelavanfinance.in',
    address: 'Rajapalaiyam',
    workingHours: 'Mon – Sat: 9:30 AM – 6:30 PM', mapUrl: '',
  },
  about: {
    title: 'A finance partner the community trusts',
    intro: 'Sri Velavan Finance has been helping individuals, farmers, small businesses and transport operators achieve their goals with fair, transparent and quick finance.',
    story: 'What began as a single branch built on personal relationships has grown into a network of branches serving thousands of families. We combine the warmth of a neighbourhood lender with clear, documented processes – every rate is published, every calculation is shown, and every customer is treated with respect.',
    mission: 'To make quick, fair and transparent credit accessible to every family and entrepreneur in our region.',
    vision: 'To be the most trusted neighbourhood finance company – known for honesty, speed and care.',
    values: [
      { title: 'Transparency', text: 'Published rates and a complete calculation breakdown – no hidden charges.' },
      { title: 'Speed', text: 'Quick evaluation and same-day processing for most gold loans.' },
      { title: 'Safety', text: 'Pledged ornaments are stored in secure, insured vaults.' },
      { title: 'Respect', text: 'Friendly staff who speak your language and value your time.' },
    ],
    stats: [
      { value: '25+', label: 'Years' }, { value: '12', label: 'Branches' },
      { value: '50K+', label: 'Customers' }, { value: '₹500 Cr+', label: 'Loans disbursed' },
    ],
    imageUrl: '',
  },
  services: {
    autoTitle: 'Auto Finance',
    autoText: 'Finance for new and used two-wheelers, cars and commercial heavy vehicles with flexible tenures.',
    goldTitle: 'Gold Loan Finance',
    goldText: 'Instant loans against 22K gold and silver ornaments at today\'s published rate.',
  },
  whyChoose: {
    title: 'Why choose Sri Velavan Finance?',
    subtitle: 'Decades of trust, modern transparency.',
    items: [
      { icon: 'zap', title: 'Quick approval', text: 'Minimal documents and quick verification at your nearest branch.' },
      { icon: 'shield', title: 'Secure vaults', text: 'Your gold is stored in high-security, insured vaults.' },
      { icon: 'percent', title: 'Transparent rates', text: 'Rates are published daily. Every calculation is shown in full.' },
      { icon: 'map-pin', title: 'Branches near you', text: 'Walk into any of our branches for friendly, local support.' },
      { icon: 'calendar', title: 'Flexible tenure', text: 'Choose a repayment period that suits your cash flow.' },
      { icon: 'headset', title: 'Personal service', text: 'Talk to real people – by phone, WhatsApp or in person.' },
    ],
  },
  howItWorks: {
    title: 'How it works',
    subtitle: 'From enquiry to approval in four simple steps.',
    steps: [
      { title: 'Calculate', text: 'Use our calculators to estimate your EMI or gold loan eligibility.' },
      { title: 'Submit enquiry', text: 'Share your details and choose your preferred branch.' },
      { title: 'Verification', text: 'Our team reviews and verifies your enquiry and documents.' },
      { title: 'Get funds', text: 'On final approval, the loan is processed at the branch.' },
    ],
  },
  footer: {
    tagline: 'Vehicle finance and gold loans with transparency, speed and care.',
    copyright: '© Sri Velavan Finance. All rights reserved.',
    regNote: 'Loans are subject to verification, documentation and the company\'s credit policy.',
    socials: { facebook: '', instagram: '', youtube: '' },
  },
  announcement: { enabled: true, text: 'Today\'s gold rate is live – check your eligibility in 30 seconds.', link: '/gold-loan' },
  policies: {
    privacy: 'We collect only the information required to respond to your enquiry (name, mobile number, loan details and preferred branch). Your information is never sold or shared with third parties for marketing. Data is stored securely and accessed only by authorised staff. You may request correction or deletion of your data by contacting any branch.',
    terms: 'All calculations on this website are estimates for information only. Interest rates, gold and silver rates, eligibility percentages and charges are set by Sri Velavan Finance and may change. Submission of an enquiry does not constitute a loan offer or sanction. Final loan terms are subject to verification, documentation and approval.',
    disclaimer: 'Estimated loan calculation only. Final loan terms and approval are subject to verification by Sri Velavan Finance.',
  },
};

/**
 * Stored section merged over its defaults, so fields added to a section after it was first saved
 * still reach the website and show up in the admin editor.
 */
export function contentWithDefaults(key: ContentKey, stored: unknown): unknown {
  const def = defaultContent[key];
  if (stored && typeof stored === 'object' && !Array.isArray(stored)) return { ...def, ...(stored as object) };
  return stored ?? def;
}
