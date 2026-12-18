import { z } from 'zod';

/** Indian mobile: 10 digits starting 6-9. Accepts +91 / 0 prefixes and spaces. */
export const normalizeMobile = (raw: string) => {
  let s = String(raw ?? '').replace(/[\s-]/g, '');
  if (s.startsWith('+91')) s = s.slice(3);
  else if (s.length === 12 && s.startsWith('91')) s = s.slice(2);
  else if (s.length === 11 && s.startsWith('0')) s = s.slice(1);
  return s;
};
export const indianMobile = z
  .string({ required_error: 'Mobile number is required' })
  .transform(normalizeMobile)
  .refine((s) => /^[6-9]\d{9}$/.test(s), 'Enter a valid 10-digit Indian mobile number');

export const personName = z.string().trim().min(2, 'Name is too short').max(120)
  .regex(/^[\p{L} .'-]+$/u, 'Name can contain letters, spaces, dot and hyphen only');
export const optionalEmail = z.string().trim().email('Enter a valid email').max(150).optional().or(z.literal('').transform(() => undefined));
export const uuidParam = z.string().uuid('Invalid id');
export const pincode = z.string().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit pincode');
export const money = (label: string) => z.coerce.number({ invalid_type_error: `${label} must be a number` }).finite().min(0, `${label} cannot be negative`).max(1_000_000_000);
export const pagination = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
