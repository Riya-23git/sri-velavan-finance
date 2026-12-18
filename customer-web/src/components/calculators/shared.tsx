import { useState, type ChangeEvent } from 'react';
import { ChevronDown, ShieldAlert } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Step } from '../../lib/types';
import { inr2, num } from '../../lib/format';
import { useSite } from '../../context/SiteContext';

export const fmtStep = (s: Step) =>
  typeof s.value === 'string' ? s.value
    : s.unit === 'INR' ? inr2(s.value) : s.unit === '%' ? `${num(s.value, 3)}%` : s.unit === 'g' ? `${num(s.value, 3)} g` : s.unit === 'months' ? `${s.value} months` : String(s.value);

export function Breakdown({ steps, extra }: { steps: Step[]; extra?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-2xl bg-white ring-1 ring-[#E9C46A]/60">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left text-sm font-bold text-[#7A0610] sm:px-5">
        Complete calculation breakdown
        <ChevronDown className={`h-5 w-5 shrink-0 text-[#C08A16] transition ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
            <table className="w-full text-sm">
              <tbody>
                {steps.map((s, i) => (
                  <tr key={i} className="border-t border-brand-ink/5">
                    <td className="px-5 py-2.5 text-brand-ink/75">{s.label}{s.formula && <span className="block text-xs text-brand-ink/45">{s.formula}</span>}</td>
                    <td className="px-5 py-2.5 text-right font-bold tabular-nums">{fmtStep(s)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {extra}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Disclaimer() {
  const { site } = useSite();
  return (
    <p className="flex gap-2 rounded-xl bg-brand-sand px-4 py-3 text-xs leading-relaxed text-brand-ink/70 ring-1 ring-[#E9C46A]/40">
      <ShieldAlert className="h-4 w-4 shrink-0 text-brand-gold" />
      {site?.content.policies.disclaimer || 'Estimated loan calculation only. Final loan terms and approval are subject to verification by Sri Velavan Finance.'}
    </p>
  );
}

const withCommas = (n: number) => (n ? n.toLocaleString('en-IN', { maximumFractionDigits: 0 }) : '');

/** Rupee amount box: whole rupees, with Indian commas (1,00,000) added while typing */
export function MoneyInput({ id, label, value, onChange, hint, error, suffix, compact = false }: {
  id: string; label: string; value: number; onChange: (v: number) => void; hint?: string; error?: string; suffix?: string;
  /** For two boxes side by side: tighter on phones, so 8-digit amounts still fit */
  compact?: boolean;
}) {
  const change = (e: ChangeEvent<HTMLInputElement>) => {
    const el = e.target;
    const digits = (t: string) => t.split('.')[0].replace(/\D/g, '');
    const before = digits(el.value.slice(0, el.selectionStart ?? el.value.length)).length;
    const n = Number(digits(el.value).slice(0, 10));
    // Put the commas in here and keep the cursor after the same digit, so editing in the middle works
    el.value = withCommas(n);
    let at = 0;
    for (let seen = 0; at < el.value.length && seen < before; at++) if (/\d/.test(el.value[at])) seen++;
    el.setSelectionRange(at, at);
    onChange(n);
  };
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold text-brand-ink/80">{label}</label>
        {suffix && <span className={`text-xs font-semibold text-brand-ink/50 ${compact ? 'hidden sm:inline' : ''}`}>{suffix}</span>}
      </div>
      <div className="relative">
        <span className={`pointer-events-none absolute top-1/2 -translate-y-1/2 font-bold text-brand-ink/40 ${compact ? 'left-3 max-[374px]:left-2.5 sm:left-4' : 'left-4'}`}>₹</span>
        <input id={id} type="text" inputMode="numeric" autoComplete="off" className={`field font-bold tabular-nums ${compact ? 'pl-7 pr-2 max-[374px]:pl-6 max-[374px]:pr-1 max-[374px]:text-[13px] sm:pl-9 sm:pr-4' : 'pl-9'}`} value={withCommas(value)}
          onChange={change} aria-invalid={!!error} />
      </div>
      {error ? <p className="field-error">{error}</p> : hint ? <p className="mt-1 text-xs text-brand-ink/50">{hint}</p> : null}
    </div>
  );
}

export function Donut({ a, b, labelA, labelB }: { a: number; b: number; labelA: string; labelB: string }) {
  const total = a + b || 1; const pa = a / total;
  const r = 42; const c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 100 100" className="h-16 w-16 shrink-0 -rotate-90" role="img" aria-label={`${labelA} ${Math.round(pa * 100)}%, ${labelB} ${Math.round((1 - pa) * 100)}%`}>
        <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="14" />
        <circle cx="50" cy="50" r={r} fill="none" stroke="#FFD000" strokeWidth="14" strokeDasharray={`${pa * c} ${c}`} />
      </svg>
      <ul className="space-y-1.5 whitespace-nowrap text-xs">
        <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-brand-yellow" />{labelA} <b className="ml-1">{Math.round(pa * 100)}%</b></li>
        <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-white/25" />{labelB} <b className="ml-1">{Math.round((1 - pa) * 100)}%</b></li>
      </ul>
    </div>
  );
}
