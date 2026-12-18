import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Bike, Calculator, Car, History, Lock, Sparkles, Truck } from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import type { AutoCategory, AutoResult, VehicleCondition } from '../../lib/types';
import { inr, inr2, words } from '../../lib/format';
import { useDebounced } from '../../lib/useDebounced';
import { Alert, Spinner } from '../ui';
import { Breakdown, Disclaimer, Donut, MoneyInput } from './shared';
import { EnquiryForm } from './EnquiryForm';
import { useAuth } from '../../context/AuthContext';
import type { CalcLogin, CalcState } from '../../lib/calculatorLogin';
import { ARROW_MAROON, CTA, CTA_GOLD, HOVER_FILL, SHINE } from '../ui/lux';

const ICON = { TWO_WHEELER: Bike, FOUR_WHEELER: Car, HEAVY_VEHICLE: Truck } as const;
const CONDITIONS = [{ key: 'NEW', label: 'New vehicle', Icon: Sparkles }, { key: 'USED', label: 'Old vehicle', Icon: History }] as const;
/** Months the customer can choose: the shortest and longest tenure set in Admin, and every 6 months in between (every month for short ranges) */
const tenureOptions = (min: number, max: number) => {
  const step = max - min >= 24 ? 6 : 1;
  const list = new Set([min, max]);
  for (let m = Math.ceil(min / step) * step; m < max; m += step) list.add(m);
  return [...list].sort((a, b) => a - b);
};
/** Gold when picked, white with a gold line otherwise: vehicle type, new / old and months all share it */
const PICKED = 'bg-gradient-to-b from-[#FFE9A8] via-[#F7CD62] to-[#E7AE36] text-[#4A070B] shadow-[0_10px_22px_-12px_rgba(185,120,20,.9)] ring-1 ring-[#B8801E]/50';
const UNPICKED = 'bg-white text-[#7A0610]/70 ring-1 ring-[#E9C46A]/70 hover:bg-[#FFF6E6] hover:text-[#7A0610]';
const DEFAULT_PRICE = { TWO_WHEELER: 120000, FOUR_WHEELER: 850000, HEAVY_VEHICLE: 3200000 } as const;

export function AutoCalculator({ categories, initial }: { categories: AutoCategory[]; initial?: AutoCategory['category'] }) {
  const nav = useNavigate();
  const loc = useLocation() as { pathname: string; search: string; state: CalcState | null };
  const { customer, visitor: login, setVisitor: setLogin } = useAuth();
  /** Loan details to put back after the login page; dropped once another vehicle type is picked */
  const restore = useRef(categories.some((c) => c.category === loc.state?.calc?.category) ? loc.state?.calc : undefined);
  const [cat, setCat] = useState<AutoCategory['category']>(restore.current?.category ?? initial ?? categories[0]?.category ?? 'TWO_WHEELER');
  const cfg = categories.find((c) => c.category === cat) ?? categories[0];
  const [condition, setCondition] = useState<VehicleCondition>('NEW');
  const [price, setPrice] = useState<number>(DEFAULT_PRICE[cat]);
  const [down, setDown] = useState<number>(0);
  /** Down payment the customer asked for; kept so a price change can go back to it once the limits allow it again */
  const wantedDown = useRef(0);
  const [tenure, setTenure] = useState<number>(24);
  const [result, setResult] = useState<AutoResult | null>(null);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  /** The EMI is hidden until "Calculate EMI" is pressed (and the visitor is logged in); after that it follows every change */
  const [shown, setShown] = useState(!!restore.current && !!loc.state?.show);
  const [busy, setBusy] = useState(false);
  /** True once the customer changes a value: only then are the new figures saved for the admin */
  const touched = useRef(false);

  // Back from the login page: bring the EMI into view
  useEffect(() => {
    if (!restore.current || !loc.state?.show) return;
    const t = setTimeout(() => (window.innerWidth < 1024 ? resultRef : rootRef).current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250);
    return () => clearTimeout(t);
    // only when the calculator opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Opens the login page with the loan details; it comes back here and shows the EMI */
  const goLogin = () => {
    const from = loc.pathname + loc.search;
    nav(from, { replace: true, state: { calc: inputs }, preventScrollReset: true }); // the Back button also keeps the details
    nav('/login', { state: { from, calc: inputs } });
  };
  const calculate = async () => {
    setBusy(true); setErr(null); setFieldErr({});
    try {
      let r: { result: AutoResult; login?: CalcLogin };
      try { r = await api('/public/calculate/auto', { body: { ...inputs, save: true } }); }
      catch (e) {
        if ((e as ApiError).status !== 401) throw e;
        // Already logged in to the customer account: no second login
        if (!customer?.name) { goLogin(); return; }
        r = await api('/public/calculator-login', { body: { name: customer.name, mobile: customer.mobile, inputs } });
      }
      if (r.login) setLogin(r.login);
      setResult(r.result); setShown(true);
    } catch (e) {
      const ae = e as ApiError;
      setFieldErr(Object.fromEntries((ae.fields ?? []).map((f) => [f.field.replace(/^inputs\./, ''), f.message])));
      setErr(ae.fields?.length ? 'Please correct the loan details marked in red.' : ae.message);
    } finally { setBusy(false); }
  };

  const lastInitial = useRef(initial);
  useEffect(() => { if (initial && initial !== lastInitial.current) setCat(initial); lastInitial.current = initial; }, [initial]);
  // Reset sensible defaults whenever the category (or its admin config) changes
  useEffect(() => {
    if (!cfg) return;
    setShowForm(false); setFieldErr({}); setErr(null);
    touched.current = false;
    const back = restore.current;
    if (back?.category === cfg.category) {
      setPrice(back.vehiclePrice); wantedDown.current = back.downPayment; setDown(back.downPayment);
      setTenure(back.tenureMonths); setCondition(back.vehicleCondition ?? 'NEW');
      return;
    }
    restore.current = undefined;
    const p = DEFAULT_PRICE[cfg.category];
    setPrice(p);
    wantedDown.current = Math.ceil((p * (100 - cfg.maxFinancePercent + 5)) / 100 / 1000) * 1000;
    setDown(wantedDown.current);
    setTenure(Math.min(cfg.maxTenureMonths, Math.max(cfg.minTenureMonths, cfg.category === 'TWO_WHEELER' ? 24 : 48)));
    setCondition('NEW');
  }, [cfg]);

  const loan = Math.max(0, price - down);
  const inputs = useMemo(() => ({ category: cat, ...(cfg?.hasVehicleCondition ? { vehicleCondition: condition } : {}), vehiclePrice: price, downPayment: down, tenureMonths: tenure }), [cat, cfg, condition, price, down, tenure]);
  const debounced = useDebounced(inputs, 300);

  useEffect(() => {
    if (!shown || !cfg || debounced.category !== cfg.category) { setLoading(false); return; }
    const ctl = new AbortController();
    setLoading(true);
    api<{ result: AutoResult }>('/public/calculate/auto', { body: { ...debounced, ...(touched.current ? { save: true } : {}) }, signal: ctl.signal })
      .then((d) => { setResult(d.result); setFieldErr({}); setErr(null); })
      .catch((e: ApiError) => {
        if (e.name === 'AbortError') return;
        setResult(null);
        if (e.status === 401) { setLogin(null); setShown(false); setShowForm(false); return; }
        setFieldErr(Object.fromEntries((e.fields ?? []).map((f) => [f.field, f.message])));
        setErr(e.fields?.length ? null : e.message);
      })
      // An aborted (superseded) request must not hide the spinner of the request that replaced it
      .finally(() => { if (!ctl.signal.aborted) setLoading(false); });
    return () => ctl.abort();
  }, [debounced, cfg, shown, setLogin]);

  if (!cfg) return <Alert kind="info">Auto finance is currently not available. Please contact your nearest branch.</Alert>;
  const minDown = Math.ceil(price * (100 - cfg.maxFinancePercent) / 100);
  /** Highest loan for this price: the finance % limit or the maximum loan, whichever is lower */
  const loanMax = Math.max(cfg.minLoanAmount, Math.floor(Math.min(cfg.maxLoanAmount, (price * cfg.maxFinancePercent) / 100)));
  const changeDown = (v: number) => { touched.current = true; wantedDown.current = v; setDown(v); };
  /** Keeps the down payment inside what the loan limits allow for the new price */
  const changePrice = (p: number) => {
    touched.current = true;
    setPrice(p);
    const lo = Math.ceil(Math.max((p * (100 - cfg.maxFinancePercent)) / 100, p - cfg.maxLoanAmount));
    const hi = Math.floor(p - cfg.minLoanAmount);
    setDown(lo <= hi ? Math.min(Math.max(wantedDown.current, lo), hi) : wantedDown.current);
  };
  const months = tenureOptions(cfg.minTenureMonths, cfg.maxTenureMonths);
  const fee = cfg.processingFeeType === 'PERCENT' ? `${cfg.processingFeeValue}% of loan` : inr(cfg.processingFeeValue);

  return (
    <div ref={rootRef} className="scroll-mt-28 overflow-hidden rounded-[24px] bg-white shadow-[0_24px_50px_-30px_rgba(122,6,16,.45)] ring-1 ring-[#E9C46A]/80 sm:rounded-4xl">
      <div className="grid lg:grid-cols-2">
        {/* Inputs */}
        <div className="flex flex-col gap-5 bg-gradient-to-b from-[#FFFCF5] to-white p-5 sm:p-7">
          <div role="tablist" aria-label="Vehicle category" className="grid grid-cols-3 gap-2 sm:gap-3">
            {categories.map((c) => {
              const Icon = ICON[c.category];
              const active = c.category === cat;
              return (
                <button key={c.category} role="tab" aria-selected={active} type="button" onClick={() => setCat(c.category)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2.5 text-xs font-bold transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#9E0A14]/25 sm:flex-row sm:gap-2 sm:py-3 sm:text-sm ${active ? PICKED : UNPICKED}`}>
                  <Icon className="h-5 w-5 shrink-0" /><span className="text-center leading-tight">{c.displayName.replace(' Finance', '')}</span>
                </button>
              );
            })}
          </div>

          {cfg.hasVehicleCondition && (
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold text-brand-ink/80">Is the vehicle new or old?</legend>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                {CONDITIONS.map(({ key, label, Icon }) => {
                  const on = condition === key;
                  return (
                    <label key={key} className={`flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-1 py-3 text-[13px] font-bold transition sm:gap-2 sm:text-sm has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[#9E0A14]/25 ${on ? PICKED : UNPICKED}`}>
                      <input type="radio" name="vehicle-condition" value={key} checked={on} onChange={() => { touched.current = true; setCondition(key); }} className="sr-only" />
                      <Icon className="h-4 w-4 shrink-0" aria-hidden />{label}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          <MoneyInput id="price" label="Vehicle price" value={price} onChange={changePrice} suffix={words(price)} error={fieldErr.vehiclePrice} />
          {/* Two sides of the same price: changing one updates the other */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <MoneyInput compact id="down" label="Down payment" value={down} onChange={changeDown}
            suffix={price > 0 ? `${Math.round((down / price) * 100)}% of price` : ''} hint={`Minimum ${inr(minDown)}`} error={fieldErr.downPayment} />
            <MoneyInput compact id="loan" label="Loan amount" value={loan} onChange={(v) => changeDown(Math.max(0, price - v))}
            suffix={words(loan)} hint={`${inr(cfg.minLoanAmount)} – ${inr(loanMax)}`} error={fieldErr.loanAmount} />
          </div>

          <fieldset>
            <legend className="mb-2 text-sm font-semibold text-brand-ink/80">Loan tenure – choose months</legend>
            <div className={`grid gap-2 ${months.length > 6 ? 'grid-cols-5 sm:grid-cols-7' : 'grid-cols-3 min-[360px]:grid-cols-6'}`}>
              {months.map((m) => (
                <label key={m} className={`flex cursor-pointer flex-col items-center rounded-xl py-1.5 leading-tight transition has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[#9E0A14]/25 ${tenure === m ? PICKED : UNPICKED}`}>
                  <input type="radio" name="tenure" value={m} checked={tenure === m} onChange={() => { touched.current = true; setTenure(m); }} className="sr-only" />
                  <span className="font-display text-base font-extrabold tabular-nums">{m}</span>
                  <span className="text-[10px] font-semibold opacity-80 sm:text-[11px]">months</span>
                </label>
              ))}
            </div>
            {fieldErr.tenureMonths && <p className="field-error">{fieldErr.tenureMonths}</p>}
          </fieldset>

          <p className="mt-auto flex min-h-[48px] flex-wrap items-center gap-x-2 gap-y-0.5 rounded-xl bg-gradient-to-r from-[#FFF9E6] to-[#FFEFC2] px-4 py-2.5 text-sm ring-1 ring-[#E3AE3A]/40">
            <span className="flex items-center gap-1.5 font-semibold text-brand-ink/60"><Lock className="h-3.5 w-3.5" />Processing fee</span>
            <span className="font-extrabold text-[#7A4E05]">{fee}</span>
            {cfg.otherFees.length > 0 && <span className="text-xs font-semibold text-brand-ink/55">+ {cfg.otherFees.map((f) => f.label.toLowerCase()).join(', ')}</span>}
          </p>
        </div>

        {/* Result */}
        <div ref={resultRef} className="relative flex scroll-mt-24 flex-col overflow-hidden bg-gradient-to-br from-[#C8101C] via-[#9E0A14] to-[#5E050C] p-5 text-white sm:p-7" aria-live="polite">
          <span aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#F5C451]/20 blur-3xl" />
          <span aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#FFE9A8] via-[#E3AE3A] to-[#FFE9A8] lg:inset-y-0 lg:left-0 lg:right-auto lg:h-auto lg:w-[3px] lg:bg-gradient-to-b" />
          <div className="vel-pattern pointer-events-none absolute inset-0 opacity-50" />
          {!shown && (
            <div className="relative flex flex-1 flex-col">
              <div className="flex flex-1 flex-col items-center justify-center py-4 text-center sm:py-8">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-gradient-to-b from-[#FFE9A8] to-[#E7AE36] text-[#7A0610]"><Calculator className="h-7 w-7" /></span>
                <h3 className="gold-text mt-4 font-display text-2xl font-extrabold sm:text-3xl">See your monthly EMI</h3>
                <p className="mt-1.5 max-w-xs text-sm text-white/80">Fill in the loan details, then press Calculate EMI.</p>
                {err && <div className="mt-5 w-full text-left"><Alert>{err}</Alert></div>}
              </div>
              <button type="button" onClick={calculate} disabled={busy} className={`${CTA} ${CTA_GOLD} mt-4 w-full justify-between disabled:pointer-events-none disabled:opacity-70`}>
                <span aria-hidden className={HOVER_FILL + ' from-[#7A0610] to-[#3B0A0F]'} />
                <span aria-hidden className={SHINE} />
                <span className="relative">{busy ? 'Please wait…' : 'Calculate EMI'}</span>
                <span className={ARROW_MAROON}>{busy ? <Spinner className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}</span>
              </button>
            </div>
          )}
          {shown && <>
          <div className="relative flex-1">
            <p className="text-sm font-semibold text-white/75">Your monthly EMI</p>
            <div className="mt-1 flex items-end gap-3">
              <AnimatePresence mode="popLayout">
                <motion.p key={result?.monthlyEmi ?? 'x'} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }}
                  className="gold-text font-display text-4xl font-extrabold tabular-nums min-[380px]:text-5xl sm:text-6xl">
                  {result ? inr(Math.round(result.monthlyEmi)) : '—'}
                </motion.p>
              </AnimatePresence>
              {loading && <Spinner className="mb-3 h-5 w-5 text-brand-yellow" />}
            </div>
            <p className="mt-1 text-sm text-white/70">for {result?.tenureMonths ?? tenure} months</p>

            {err && <div className="mt-5"><Alert>{err}</Alert></div>}
            {!result && !err && Object.keys(fieldErr).length > 0 && (
              <p className="mt-5 rounded-xl bg-white/10 p-4 text-sm">Please correct the loan details marked in red. Then you can send your enquiry.</p>
            )}

            {result && (
              <>
                <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:gap-x-6">
                  {[
                    ['Vehicle price', result.vehiclePrice], ['Down payment', result.downPayment],
                    ['Finance amount', result.financeAmount], ['Total repayment', result.totalRepayment],
                    ['Processing charges', result.processingFee], ['Loan tenure', `${result.tenureMonths} months`],
                  ].map(([k, v]) => (
                    <div key={k as string} className="min-w-0 border-b border-[#F5C451]/25 pb-2.5">
                      <dt className="text-white/65">{k}</dt>
                      <dd className="mt-0.5 break-words font-display text-base font-bold tabular-nums sm:text-lg">{typeof v === 'number' ? inr2(v) : v}</dd>
                    </div>
                  ))}
                </dl>
                {result.otherFeesTotal > 0 && <p className="mt-3 text-xs text-white/70">Other charges: {result.otherFees.map((f) => `${f.label} ${inr(f.amount)}`).join(', ')}</p>}
                {/* beside the EMI where there is room, otherwise under the figures */}
                <div className="mt-5 sm:max-lg:absolute sm:max-lg:right-0 sm:max-lg:top-4 sm:max-lg:mt-0 xl:absolute xl:right-0 xl:top-4 xl:mt-0"><Donut a={result.financeAmount} b={result.downPayment} labelA="Loan" labelB="Down payment" /></div>
              </>
            )}
          </div>
          <button type="button" disabled={!result && loading} onClick={() => {
            // Loan details need correcting first: take the customer to the marked box instead of doing nothing
            if (!result) { rootRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(); return; }
            setShowForm(true); setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80); }}
            className={`${CTA} ${CTA_GOLD} mt-6 w-full justify-between disabled:pointer-events-none disabled:opacity-60`}>
            <span aria-hidden className={HOVER_FILL + ' from-[#7A0610] to-[#3B0A0F]'} />
            <span aria-hidden className={SHINE} />
            <span className="relative">Submit Loan Enquiry</span>
            <span className={ARROW_MAROON}><ArrowRight className="h-4 w-4" /></span>
          </button>
          </>}
        </div>
      </div>

      {shown && result && (
        <div className="space-y-3 border-t border-[#E9C46A]/50 p-5 sm:px-7 sm:py-5">
          <Breakdown steps={result.steps} extra={
            <div className="overflow-x-auto border-t border-brand-ink/5 p-5">
              <p className="mb-2 text-sm font-bold">Year-wise repayment</p>
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs text-brand-ink/55"><th className="py-1.5">Year</th><th className="text-right">EMI paid</th><th className="text-right">Loan balance</th></tr></thead>
                <tbody>{result.yearlySchedule.map((y) => (
                  <tr key={y.year} className="border-t border-brand-ink/5"><td className="py-1.5">{y.year}</td><td className="text-right tabular-nums">{inr(y.amountPaid)}</td><td className="text-right tabular-nums">{inr(y.closingBalance)}</td></tr>
                ))}</tbody>
              </table>
            </div>
          } />
          <Disclaimer />
        </div>
      )}

      <AnimatePresence>
        {showForm && result && (
          <motion.div ref={formRef} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-[#E9C46A]/50 bg-gradient-to-b from-brand-blush to-[#FFF8EE]">
            <div className="p-5 sm:p-8">
              <h3 className="text-2xl font-extrabold text-[#AB261D]">Your details</h3>
              <p className="mb-6 mt-1 text-sm text-brand-ink/60">{result.categoryName}{result.vehicleCondition ? ` (${result.vehicleCondition === 'USED' ? 'old' : 'new'} vehicle)` : ''}: {inr(result.financeAmount)} for {result.tenureMonths} months, EMI {inr(Math.round(result.monthlyEmi))}</p>
              <EnquiryForm type="AUTO" inputs={debounced} calculation={result} contact={login ?? undefined} onDone={() => setShowForm(false)} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
