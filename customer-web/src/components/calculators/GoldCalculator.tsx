import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Gem, Coins, Lock } from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import type { GoldResult, GoldType } from '../../lib/types';
import { dateTime, inr, inr2, num } from '../../lib/format';
import { useDebounced } from '../../lib/useDebounced';
import { Alert, Field, Spinner } from '../ui';
import { Breakdown, Disclaimer } from './shared';
import { EnquiryForm } from './EnquiryForm';
import { ARROW_MAROON, CTA, CTA_GOLD, HOVER_FILL, SHINE } from '../ui/lux';

export function GoldCalculator({ loanTypes, initial }: { loanTypes: GoldType[]; initial?: GoldType['metal'] }) {
  const [metal, setMetal] = useState<GoldType['metal']>(initial ?? loanTypes[0]?.metal ?? 'GOLD_22K');
  const cfg = loanTypes.find((l) => l.metal === metal) ?? loanTypes[0];
  const [weight, setWeight] = useState('20');
  const [stone, setStone] = useState('');
  const [purity, setPurity] = useState('');
  const [items, setItems] = useState('1');
  const [result, setResult] = useState<GoldResult | null>(null);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => { if (initial) setMetal(initial); }, [initial]);
  useEffect(() => {
    if (!cfg) return;
    setPurity(cfg.purityOptions[0]?.code ?? '');
    setWeight(cfg.metal === 'SILVER' ? '250' : '20');
    setStone(''); setShowForm(false);
  }, [cfg]);

  const inputs = useMemo(() => ({
    metal, grossWeight: Number(weight) || 0, stoneWeight: Number(stone) || 0, purityCode: purity || undefined, items: Math.max(1, Number(items) || 1),
  }), [metal, weight, stone, purity, items]);
  const debounced = useDebounced(inputs, 300);

  useEffect(() => {
    if (!cfg || debounced.metal !== cfg.metal || !debounced.purityCode) { setLoading(false); return; }
    if (!(debounced.grossWeight > 0)) { setLoading(false); setResult(null); setFieldErr({ grossWeight: 'Enter the weight in grams' }); return; }
    const ctl = new AbortController();
    setLoading(true);
    api<{ result: GoldResult }>('/public/calculate/gold', { body: debounced, signal: ctl.signal })
      .then((d) => { setResult(d.result); setFieldErr({}); setErr(null); })
      .catch((e: ApiError) => {
        if (e.name === 'AbortError') return;
        setResult(null);
        setFieldErr(Object.fromEntries((e.fields ?? []).map((f) => [f.field, f.message])));
        setErr(e.fields?.length ? null : e.message);
      })
      // An aborted (superseded) request must not hide the spinner of the request that replaced it
      .finally(() => { if (!ctl.signal.aborted) setLoading(false); });
    return () => ctl.abort();
  }, [debounced, cfg]);

  if (!cfg) return <Alert kind="info">Gold loans are currently not available online. Please visit your nearest branch.</Alert>;
  const isGold = cfg.metal === 'GOLD_22K';

  return (
    <div className="overflow-hidden rounded-[24px] bg-white shadow-[0_24px_50px_-26px_rgba(17,4,5,.55)] ring-1 ring-[#E9C46A]/80 sm:rounded-4xl">
      <div className="grid lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6 bg-gradient-to-b from-[#FFFCF5] to-white p-5 sm:p-8">
          <div role="tablist" aria-label="Loan type" className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#FFF6E6] p-1.5 ring-1 ring-[#E9C46A]/60 sm:gap-2">
            {loanTypes.map((l) => {
              const active = l.metal === metal;
              const Icon = l.metal === 'GOLD_22K' ? Gem : Coins;
              return (
                <button key={l.metal} role="tab" aria-selected={active} type="button" onClick={() => setMetal(l.metal)}
                  className={`relative flex items-center justify-center gap-1.5 rounded-xl px-2 py-3 text-[13px] font-bold transition sm:gap-2 sm:px-3 sm:text-sm ${active ? 'text-[#4A070B]' : 'text-[#7A0610]/70 hover:text-[#7A0610]'}`}>
                  {active && <motion.span layoutId="metal-pill" className={`absolute inset-0 rounded-xl ${l.metal === 'GOLD_22K' ? 'bg-gradient-to-b from-[#FFE9A8] via-[#F7CD62] to-[#E7AE36] shadow-[0_10px_22px_-12px_rgba(185,120,20,.9)] ring-1 ring-[#B8801E]/50' : 'bg-gradient-to-b from-white to-[#ECEEF1] shadow-card ring-1 ring-slate-300'}`} transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }} />}
                  <Icon className="relative h-4 w-4" /><span className="relative">{l.displayName}</span>
                </button>
              );
            })}
          </div>

          <div className={`flex flex-col items-start gap-2 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between ${isGold ? 'bg-gradient-to-r from-[#FFF1CC] to-[#FFF9E6] ring-1 ring-[#E3AE3A]/40' : 'bg-slate-100 ring-1 ring-slate-200'}`}>
            <div>
              <p className="flex items-center gap-1.5 text-xs font-semibold text-brand-ink/60"><Lock className="h-3 w-3" />Today's {isGold ? 'gold (22K)' : 'silver'} rate</p>
              <p className="mt-0.5 whitespace-nowrap font-display text-2xl font-extrabold tabular-nums text-[#7A0610] sm:text-3xl">{cfg.currentRate ? inr2(cfg.currentRate.ratePerGram) : 'Not published'}<span className="text-sm font-bold text-brand-ink/50"> /gram</span></p>
            </div>
            {cfg.currentRate && <p className="text-xs text-brand-ink/55 sm:max-w-[9rem] sm:text-right">Updated {dateTime(cfg.currentRate.effectiveAt)}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Gross weight (grams)" error={fieldErr.grossWeight} htmlFor="gw" hint={`${num(cfg.minWeightGrams)} g to ${num(cfg.maxWeightGrams)} g`}>
              <input id="gw" type="number" inputMode="decimal" step="0.001" min="0" className="field text-lg font-bold" value={weight} onChange={(e) => setWeight(e.target.value)} />
            </Field>
            <Field label="Stone / non-metal weight (g)" error={fieldErr.stoneWeight} htmlFor="sw" hint="Optional">
              <input id="sw" type="number" inputMode="decimal" step="0.001" min="0" className="field" value={stone} onChange={(e) => setStone(e.target.value)} placeholder="0" />
            </Field>
            <Field label="Purity" error={fieldErr.purityCode} htmlFor="pur">
              <select id="pur" className="field" value={purity} onChange={(e) => setPurity(e.target.value)}>
                {cfg.purityOptions.map((p) => <option key={p.code} value={p.code}>{p.label}</option>)}
              </select>
            </Field>
            <Field label="Number of items" error={fieldErr.items} htmlFor="items" hint="Optional">
              <input id="items" type="number" min="1" max="500" className="field" value={items} onChange={(e) => setItems(e.target.value)} />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-2xl bg-white p-4 ring-1 ring-[#E9C46A]/60">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-brand-ink/60"><Lock className="h-3 w-3" />Loan eligibility</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-[#9E0A14]">{cfg.ltvPercent}%</p>
              <p className="text-xs text-brand-ink/55">of assessed metal value</p>
            </div>
            <div className="rounded-2xl bg-white p-4 ring-1 ring-[#E9C46A]/60">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-brand-ink/60"><Lock className="h-3 w-3" />Interest</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-[#9E0A14]">{cfg.interestRateMonthly != null ? `${cfg.interestRateMonthly}%` : '—'}</p>
              <p className="text-xs text-brand-ink/55">per month{cfg.maxTenureMonths ? `, up to ${cfg.maxTenureMonths} months` : ''}</p>
            </div>
          </div>
          {cfg.valuationNotes && <p className="text-xs leading-relaxed text-brand-ink/55">{cfg.valuationNotes}</p>}
        </div>

        <div className="relative flex flex-col overflow-hidden bg-gradient-to-br from-[#C8101C] via-[#9E0A14] to-[#5E050C] p-5 text-white sm:p-8" aria-live="polite">
          <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#FFE9A8] via-[#E3AE3A] to-[#FFE9A8] lg:inset-y-0 lg:left-0 lg:right-auto lg:h-auto lg:w-[3px] lg:bg-gradient-to-b" />
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#F5C451]/20 blur-3xl" />
          <div className="relative flex-1">
            <p className="text-sm font-semibold text-white/70">Estimated eligible loan</p>
            <div className="mt-1 flex items-end gap-3">
              <AnimatePresence mode="popLayout">
                <motion.p key={result?.eligibleLoanAmount ?? 'x'} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }}
                  className="gold-text font-display text-4xl font-extrabold tabular-nums min-[380px]:text-5xl sm:text-6xl">{result ? inr(result.eligibleLoanAmount) : '—'}</motion.p>
              </AnimatePresence>
              {loading && <Spinner className="mb-3 h-5 w-5 text-brand-yellow" />}
            </div>
            {result && <p className="mt-1 text-sm text-white/70">About {inr(result.netAmountPayable)} in hand after processing fee</p>}
            {err && <div className="mt-5"><Alert>{err}</Alert></div>}
            {result?.belowMinimum && <p className="mt-4 rounded-xl bg-white/10 p-3 text-xs">This is below our minimum loan of {inr(cfg.minLoanAmount)}. Please visit the branch to discuss.</p>}

            {result && (
              <dl className="mt-7 grid grid-cols-2 gap-x-4 gap-y-4 text-sm sm:gap-x-6">
                {[
                  ['Metal type', result.metalName], ['Weight', `${num(result.grossWeight, 3)} g`],
                  ['Rate per gram', inr2(result.ratePerGram)], ['Assessed weight', `${num(result.assessedWeight, 3)} g`],
                  ['Estimated metal value', inr2(result.estimatedMetalValue)], ['Loan-to-value', `${result.ltvPercent}%`],
                ].map(([k, v]) => (
                  <div key={k} className="min-w-0 border-b border-[#F5C451]/25 pb-3">
                    <dt className="text-white/60">{k}</dt><dd className="mt-0.5 break-words font-display text-base font-bold tabular-nums sm:text-lg">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          <button type="button" disabled={!result || result.eligibleLoanAmount <= 0}
            onClick={() => { setShowForm(true); setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80); }}
            className={`${CTA} ${CTA_GOLD} mt-8 w-full justify-between disabled:pointer-events-none disabled:opacity-60`}>
            <span aria-hidden className={HOVER_FILL + ' from-[#9E0A14] to-[#5E050C]'} />
            <span aria-hidden className={SHINE} />
            <span className="relative">Submit Gold Loan Enquiry</span>
            <span className={ARROW_MAROON}><ArrowRight className="h-4 w-4" /></span>
          </button>
        </div>
      </div>

      {result && (
        <div className="space-y-4 border-t border-[#E9C46A]/50 p-5 sm:p-8">
          <Breakdown steps={result.steps} />
          <p className="text-xs text-brand-ink/55">The loan amount is a percentage of the assessed value – not the full market value of your ornaments.</p>
          <Disclaimer />
        </div>
      )}

      <AnimatePresence>
        {showForm && result && (
          <motion.div ref={formRef} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden border-t border-[#E9C46A]/50 bg-gradient-to-b from-brand-sand to-[#FFF8EE]">
            <div className="p-5 sm:p-8">
              <h3 className="text-2xl font-extrabold text-[#AB261D]">Your details</h3>
              <p className="mb-6 mt-1 text-sm text-brand-ink/60">{result.metalName}, {num(result.grossWeight, 3)} g, eligible up to {inr(result.eligibleLoanAmount)}</p>
              <EnquiryForm type="GOLD" inputs={debounced} calculation={result} ctaLabel="Submit Gold Loan Enquiry" onDone={() => setShowForm(false)} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
