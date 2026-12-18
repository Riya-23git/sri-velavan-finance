import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Send, User, Phone, MapPin, Mail, Tag, MessageSquare, IndianRupee, AlertCircle, ChevronDown, Check } from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import type { AutoResult, Branch, GoldResult } from '../../lib/types';
import { Alert, Spinner } from '../ui';
import { EnquirySent, type SentEnquiry } from '../EnquirySent';
import { inr, mobileDigits } from '../../lib/format';

type Props =
  | { type: 'AUTO'; inputs: Record<string, unknown>; calculation: AutoResult; ctaLabel?: string }
  | { type: 'GOLD'; inputs: Record<string, unknown>; calculation: GoldResult; ctaLabel?: string }
  | { type: 'GENERAL'; inputs?: undefined; calculation?: undefined; ctaLabel?: string };
/** Name and mobile already given in the calculator login, so they need not be typed again */
type Contact = { contact?: { name: string; mobile: string } };
/** Called when the "Enquiry submitted" alert is closed */
type Done = { onDone?: () => void };

let branchCache: Branch[] | null = null;
/** Published branches (cached for the session). `loaded` distinguishes "still loading" from "no branches"; a failed request is retried on next mount. */
export function useBranchList() {
  const [branches, setBranches] = useState<Branch[]>(branchCache ?? []);
  const [loaded, setLoaded] = useState(branchCache !== null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (branchCache) return;
    let alive = true;
    api<{ branches: Branch[] }>('/public/branches')
      .then((d) => { branchCache = d.branches; if (alive) { setBranches(d.branches); setLoaded(true); } })
      .catch((e: ApiError) => { if (alive) { setError(e.message); setLoaded(true); } });
    return () => { alive = false; };
  }, []);
  return { branches, loaded, error };
}
export const useBranches = () => useBranchList().branches;

/* Form look: big clear labels, "Required"/"Optional" tags, icon inside every box, plain-language errors */
const INPUT = 'peer w-full rounded-xl border-2 py-2.5 pl-11 pr-3.5 text-base font-medium sm:text-[15px] text-brand-ink outline-none transition placeholder:font-normal placeholder:text-brand-ink/40 hover:border-[#E3AE3A] focus:border-[#9E0A14] focus:bg-white focus:ring-[3px] focus:ring-[#9E0A14]/10';
const inputCls = (bad?: string, locked?: boolean) => `${INPUT} ${bad ? 'border-[#D71920] bg-[#FFF5F4]' : locked ? 'border-[#EBD9AE] bg-[#F6F1E6] text-brand-ink/70' : 'border-[#EBD9AE] bg-[#FFFCF5]'}`;

function Box({ id, label, icon, required, error, hint, children, wide }: { id: string; label: string; icon: ReactNode; required?: boolean; error?: string; hint?: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className="mb-1.5 flex items-center gap-2 text-sm font-bold text-brand-ink">
        {label}
        {required
          ? <span className="rounded-full bg-[#FDE7E4] px-1.5 py-px text-[9px] font-bold uppercase tracking-wider text-[#9E0A14]">Required</span>
          : <span className="rounded-full bg-[#F4EEE2] px-1.5 py-px text-[9px] font-bold uppercase tracking-wider text-brand-ink/55">Optional</span>}
      </label>
      <div className="relative">
        {children}
        <span aria-hidden className={`pointer-events-none absolute left-3.5 top-[11px] ${error ? 'text-[#D71920]' : 'text-[#B8801E]'}`}>{icon}</span>
      </div>
      {error
        ? <p id={`${id}-msg`} className="mt-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-[#D71920]"><AlertCircle className="h-3.5 w-3.5 shrink-0" />{error}</p>
        : hint ? <p id={`${id}-msg`} className="mt-1 text-xs text-brand-ink/60">{hint}</p> : null}
    </div>
  );
}

const Caret = () => <ChevronDown aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9E0A14]" />;
const aria = (id: string, error?: string, hint?: string) => ({ 'aria-invalid': error ? true : undefined, 'aria-describedby': error || hint ? `${id}-msg` : undefined });

export function EnquiryForm(props: Props & Contact & Done) {
  const { customer } = useAuth();
  const branches = useBranches();
  const [sent, setSent] = useState<SentEnquiry | null>(null);
  const [f, setF] = useState({ name: props.contact?.name ?? '', mobile: props.contact?.mobile ?? '', email: '', branchId: '', message: '', requestedAmount: '', consent: false, subject: 'General enquiry' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const inCalculator = props.type !== 'GENERAL';
  // Opened by the calculator button: put the cursor on the first box still to fill, so it is clear where to continue
  useEffect(() => {
    if (!inCalculator) return;
    const t = setTimeout(() => formRef.current && [...formRef.current.querySelectorAll<HTMLInputElement | HTMLSelectElement>('#eq-name, #eq-mobile, #eq-branch')].find((el) => !el.value)?.focus({ preventScroll: true }), 900);
    return () => clearTimeout(t);
  }, [inCalculator]);

  useEffect(() => {
    if (customer) setF((s) => ({ ...s, name: s.name || customer.name || '', mobile: customer.mobile, branchId: s.branchId || customer.preferredBranchId || '' }));
  }, [customer]);
  /** Update a field and clear its error as soon as the customer corrects it */
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setF((s) => ({ ...s, [k]: e.target.value })); setErrors((x) => { if (!x[k]) return x; const { [k]: _, ...rest } = x; return rest; }); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (f.name.trim().length < 2) errs.name = 'Enter your name';
    if (!/^[6-9]\d{9}$/.test(f.mobile)) errs.mobile = 'Enter a valid 10-digit mobile number';
    if (!f.branchId) errs.branchId = 'Select your preferred branch';
    if (!f.consent) errs.consent = 'Please accept to continue';
    setErrors(errs);
    if (Object.keys(errs).length) {
      setTimeout(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 50);
      return;
    }
    setBusy(true); setErr(null);
    try {
      const body: Record<string, unknown> = {
        type: props.type, name: f.name.trim(), mobile: f.mobile, email: f.email || undefined, branchId: f.branchId,
        message: f.message || undefined, consent: true,
      };
      if (props.type !== 'GENERAL') { body.inputs = props.inputs; body.customerCalculation = props.calculation; }
      else body.subject = f.subject;
      if (props.type === 'GOLD' && f.requestedAmount) body.requestedAmount = Number(f.requestedAmount);
      const r = await api<{ submittedAt: string; message: string; category: string }>('/public/enquiries', { body });
      setSent({ category: r.category, submittedAt: r.submittedAt, message: r.message, branch: branches.find((b) => b.id === f.branchId)?.name });
      // Cleared so the same enquiry is not sent twice by mistake
      setF((s) => ({ ...s, message: '', requestedAmount: '', consent: false }));
    } catch (e) {
      const ae = e as ApiError;
      if (ae.fields) setErrors(Object.fromEntries(ae.fields.map((x) => [x.field.replace(/^inputs\./, ''), x.message])));
      setErr(ae.message);
    } finally { setBusy(false); }
  };

  const ic = 'h-[18px] w-[18px]';
  const mobileHint = customer ? 'Your verified number' : 'We will call you on this number';
  return (<>
    {sent && <EnquirySent sent={sent} onClose={() => { setSent(null); props.onDone?.(); }} />}
    <form ref={formRef} onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2 sm:gap-x-4 sm:gap-y-4">
      {err && <div className="sm:col-span-2"><Alert>{err}</Alert></div>}
      <Box id="eq-name" label="Full name" icon={<User className={ic} />} required error={errors.name}>
        <input id="eq-name" className={inputCls(errors.name)} value={f.name} onChange={set('name')} autoComplete="name" placeholder="Enter your full name" {...aria('eq-name', errors.name)} />
      </Box>
      <Box id="eq-mobile" label="Mobile number" icon={<Phone className={ic} />} required error={errors.mobile} hint={mobileHint}>
        <input id="eq-mobile" className={inputCls(errors.mobile, !!customer)} value={f.mobile} onChange={(e) => set('mobile')({ target: { value: mobileDigits(e.target.value) } })} inputMode="numeric" autoComplete="tel-national" readOnly={!!customer} placeholder="10-digit mobile number" {...aria('eq-mobile', errors.mobile, mobileHint)} />
      </Box>
      <Box id="eq-branch" label="Preferred branch" icon={<MapPin className={ic} />} required error={errors.branchId}>
        <select id="eq-branch" className={`${inputCls(errors.branchId)} appearance-none pr-11 ${f.branchId ? '' : 'text-brand-ink/45'}`} value={f.branchId} onChange={set('branchId')} {...aria('eq-branch', errors.branchId)}>
          <option value="">Select your branch</option>
          {branches.map((b) => <option key={b.id} value={b.id} className="text-brand-ink">{b.name} – {b.district}</option>)}
        </select>
        <Caret />
      </Box>
      <Box id="eq-email" label="Email" icon={<Mail className={ic} />} error={errors.email}>
        <input id="eq-email" type="email" className={inputCls(errors.email)} value={f.email} onChange={set('email')} autoComplete="email" placeholder="name@example.com" {...aria('eq-email', errors.email)} />
      </Box>
      {props.type === 'GOLD' && (
        <Box id="eq-amt" label="Amount you need" icon={<IndianRupee className={ic} />} error={errors.requestedAmount} hint={`Up to ${inr(props.calculation.eligibleLoanAmount)}`}>
          <input id="eq-amt" type="number" className={inputCls(errors.requestedAmount)} value={f.requestedAmount} onChange={set('requestedAmount')} max={props.calculation.eligibleLoanAmount} placeholder="Enter amount in ₹" {...aria('eq-amt', errors.requestedAmount, 'hint')} />
        </Box>
      )}
      {props.type === 'GENERAL' && (
        <Box id="eq-subj" label="I'm interested in" icon={<Tag className={ic} />} required>
          <select id="eq-subj" className={`${inputCls()} appearance-none pr-11`} value={f.subject} onChange={set('subject')}>
            {['General enquiry', 'Two wheeler finance', 'Four wheeler finance', 'Heavy vehicle finance', 'Gold loan', 'Silver loan'].map((s) => <option key={s}>{s}</option>)}
          </select>
          <Caret />
        </Box>
      )}
      <Box id="eq-msg" label="Message" icon={<MessageSquare className={ic} />} wide hint={`${f.message.length}/1000`}>
        <textarea id="eq-msg" className={`${inputCls()} min-h-[80px] resize-y`} value={f.message} onChange={set('message')} maxLength={1000} placeholder="E.g. the vehicle you want, or a good time to call" {...aria('eq-msg', undefined, 'hint')} />
      </Box>
      <div className="sm:col-span-2">
        <label className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 px-3.5 py-3 text-[13px] leading-relaxed text-brand-ink/80 transition ${errors.consent ? 'border-[#D71920] bg-[#FFF5F4]' : f.consent ? 'border-[#E3AE3A] bg-[#FFF8E6]' : 'border-[#EBD9AE] bg-[#FFFCF5] hover:border-[#E3AE3A]'}`}>
          <input type="checkbox" className="peer sr-only" checked={f.consent} onChange={(e) => { const v = e.target.checked; setF((s) => ({ ...s, consent: v })); if (v) setErrors((x) => { const { consent: _, ...rest } = x; return rest; }); }} aria-invalid={errors.consent ? true : undefined} />
          <span aria-hidden className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 transition peer-focus-visible:ring-4 peer-focus-visible:ring-[#9E0A14]/20 ${f.consent ? 'border-[#9E0A14] bg-gradient-to-b from-[#C8101C] to-[#7A0610] text-white' : errors.consent ? 'border-[#D71920] bg-white' : 'border-[#C9A55A] bg-white'}`}>
            {f.consent && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
          </span>
          <span>I agree that Sri Velavan Finance may contact me about this enquiry, and I accept the <Link to="/policies/terms" className="font-bold text-[#9E0A14] underline underline-offset-2">terms</Link> and <Link to="/policies/privacy" className="font-bold text-[#9E0A14] underline underline-offset-2">privacy policy</Link>.
            {errors.consent && <span className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#D71920]"><AlertCircle className="h-4 w-4" />{errors.consent}</span>}</span>
        </label>
      </div>
      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <button type="submit" disabled={busy}
          className="group relative inline-flex w-full items-center justify-center gap-3 overflow-hidden rounded-full bg-gradient-to-b from-[#D71920] to-[#7A0610] py-2.5 pl-2.5 pr-6 text-[15px] font-bold text-white shadow-[0_16px_30px_-14px_rgba(122,6,16,.9)] ring-1 ring-[#F5C451]/70 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto">
          <span className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/4 -skew-x-12 bg-white/25 transition-all duration-700 group-hover:left-[115%]" />
          <span className="relative grid h-7 w-7 place-items-center rounded-full bg-gradient-to-b from-[#FFE9A8] to-[#E7AE36] text-[#7A0610]">{busy ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}</span>
          <span className="relative">{busy ? 'Sending…' : props.ctaLabel ?? 'Submit Loan Enquiry'}</span>
        </button>
        {Object.keys(errors).length > 0
          ? <p role="alert" className="flex items-start gap-1.5 text-sm font-semibold text-[#D71920]"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />Not sent yet. {Object.values(errors).join('. ')}.</p>
          : <p className="text-xs text-brand-ink/60"><span className="font-bold text-[#9E0A14]">Required</span> fields must be filled.</p>}
      </div>
    </form>
  </>);
}
