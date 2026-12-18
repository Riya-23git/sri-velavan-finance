import crypto from 'crypto';
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // no 0/O/1/I confusion

/** e.g. SVF-AF-261214-7K3QX (AF = auto finance, GL = gold/silver, GE = general) */
export function makeReference(type: 'AUTO' | 'GOLD' | 'GENERAL', date = new Date()) {
  const prefix = type === 'AUTO' ? 'AF' : type === 'GOLD' ? 'GL' : 'GE';
  const ist = new Date(date.getTime() + 330 * 60_000);
  const ymd = ist.toISOString().slice(2, 10).replace(/-/g, '');
  const bytes = crypto.randomBytes(5);
  let rand = '';
  for (const b of bytes) rand += ALPHABET[b % ALPHABET.length];
  return `SVF-${prefix}-${ymd}-${rand}`;
}
