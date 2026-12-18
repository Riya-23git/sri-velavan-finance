import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Calculator, ClipboardList, IndianRupee, LogOut, Phone, SlidersHorizontal, User } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Alert, PageLoader, Spinner } from '../components/ui';
import { mobileDigits } from '../lib/format';
import { LogoMark } from '../components/Logo';
import { ARROW_GOLD, BG_CREAM, BG_MAROON, CHIP, CTA, CTA_RED, GOLD_LINE, HOVER_FILL, SHINE } from '../components/ui/lux';
import type { CalcInputs, CalcLogin } from '../lib/calculatorLogin';

const INPUT = 'w-full rounded-xl border-2 border-[#EBD9AE] bg-[#FFFCF5] py-3 text-base font-semibold text-brand-ink outline-none transition placeholder:font-normal placeholder:text-brand-ink/40 hover:border-[#E3AE3A] focus:border-[#9E0A14] focus:bg-white focus:ring-[3px] focus:ring-[#9E0A14]/10';
const LABEL = 'mb-1.5 block text-sm font-bold text-brand-ink';
const ICON = 'pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#B8801E]';
const CALC_POINTS = [
  { icon: User, text: 'Only your name and mobile number are needed.' },
  { icon: IndianRupee, text: 'You go back to the calculator and see your EMI.' },
  { icon: SlidersHorizontal, text: 'Change the loan details as often as you like.' },
];
const POINTS = [
  { icon: User, text: 'Only your name and mobile number are needed.' },
  { icon: Calculator, text: 'See your monthly EMI for any vehicle loan.' },
  { icon: ClipboardList, text: 'Send your loan enquiry in a few minutes.' },
];

function SubmitButton({ busy, children }: { busy: boolean; children: string }) {
  return (
    <button className={`${CTA} ${CTA_RED} w-full justify-between hover:text-[#4A070B] disabled:pointer-events-none disabled:opacity-70`} disabled={busy}>
      <span aria-hidden className={HOVER_FILL + ' from-[#FFE9A8] to-[#E7AE36]'} />
      <span aria-hidden className={SHINE} />
      <span className="relative">{busy ? 'Please wait…' : children}</span>
      <span className={ARROW_GOLD}>{busy ? <Spinner className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}</span>
    </button>
  );
}

/** Two-part card: maroon message on the left, form on the right */
function Shell({ heading, highlight, points, title, subtitle, children }: { heading: string; highlight: string; points: typeof POINTS; title: string; subtitle: string; children: ReactNode }) {
  return (
    <section className={`${BG_CREAM} py-8 sm:py-14 lg:py-16`}>
      <div className="container-x">
        <div className="mx-auto grid max-w-5xl overflow-hidden rounded-[24px] bg-white shadow-[0_24px_50px_-26px_rgba(122,6,16,.5)] ring-1 ring-[#E9C46A]/80 sm:rounded-4xl lg:grid-cols-2">
          <div className={`relative flex flex-col justify-center overflow-hidden ${BG_MAROON} p-6 text-white sm:p-9 lg:p-10`}>
            <div aria-hidden className="vel-pattern pointer-events-none absolute inset-0 opacity-50" />
            <span aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#F5C451]/20 blur-3xl" />
            <span aria-hidden className={`${GOLD_LINE} bottom-0 lg:hidden`} />
            <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 hidden w-[3px] bg-gradient-to-b from-[#FFE9A8] via-[#E3AE3A] to-[#FFE9A8] lg:block" />
            <div className="relative">
              <h1 className="text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">{heading}<span className="gold-text block break-words">{highlight}</span></h1>
              <ul className="mt-8 hidden space-y-5 lg:block">
                {points.map(({ icon: Icon, text }) => (
                  <li key={text} className="flex items-center gap-3.5 text-[15px] text-white/90"><span className={CHIP}><Icon className="h-[18px] w-[18px]" /></span>{text}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-col justify-center bg-gradient-to-b from-[#FFFCF5] to-white p-6 sm:p-9 lg:min-h-[500px] lg:p-10">
            <div className="flex items-center gap-4">
              <LogoMark className="h-14 w-14 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-2xl font-extrabold text-[#AB261D] sm:text-3xl">{title}</h2>
                <p className="mt-0.5 text-sm text-brand-ink/65">{subtitle}</p>
              </div>
            </div>
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}

function NameMobile({ name, setName, mobile, setMobile }: { name: string; setName: (v: string) => void; mobile: string; setMobile: (v: string) => void }) {
  return (
    <>
      <div>
        <label htmlFor="name" className={LABEL}>Name</label>
        <div className="relative">
          <User aria-hidden className={ICON} />
          <input id="name" className={`${INPUT} pl-11 pr-3.5`} value={name} maxLength={120} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="Enter your name" />
        </div>
      </div>
      <div>
        <label htmlFor="mobile" className={LABEL}>Mobile number</label>
        <div className="relative">
          <Phone aria-hidden className={ICON} />
          <span aria-hidden className="pointer-events-none absolute left-11 top-1/2 -translate-y-1/2 font-bold text-brand-ink/50">+91</span>
          <input id="mobile" className={`${INPUT} pl-[84px] pr-3.5 tabular-nums`} inputMode="numeric" autoComplete="tel-national" placeholder="10-digit number"
            value={mobile} onChange={(e) => setMobile(mobileDigits(e.target.value))} />
        </div>
      </div>
    </>
  );
}

/** Name + mobile only. From "Calculate EMI" it goes back to the calculator with the same loan details. */
function SignIn({ from, calc }: { from?: string; calc?: CalcInputs }) {
  const { customer, setVisitor } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState(customer?.name ?? '');
  const [mobile, setMobile] = useState(customer?.mobile ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(null);
    if (name.trim().length < 2) { setErr('Enter your name'); return; }
    if (!/^[6-9]\d{9}$/.test(mobile)) { setErr('Enter a valid 10-digit Indian mobile number'); return; }
    setBusy(true);
    try {
      const r = await api<{ login: CalcLogin }>('/public/calculator-login', { body: { name: name.trim(), mobile, ...(calc ? { inputs: calc } : {}) } });
      setVisitor(r.login);
      if (calc && from) nav(from, { replace: true, state: { calc, show: true } });
    } catch (x) { const ae = x as ApiError; setErr(ae.fields?.[0]?.message ?? ae.message); setBusy(false); }
  };
  return (
    <Shell heading={calc ? 'One quick step' : 'Sign in with your'} highlight={calc ? 'to see your EMI' : 'name and mobile'} points={calc ? CALC_POINTS : POINTS} title="Sign in" subtitle="Enter your name and mobile number.">
      {err && <div className="mt-5"><Alert>{err}</Alert></div>}
      <form onSubmit={submit} className="mt-6 space-y-5" noValidate>
        <NameMobile name={name} setName={setName} mobile={mobile} setMobile={setMobile} />
        <SubmitButton busy={busy}>{calc ? 'Sign in & see EMI' : 'Sign in'}</SubmitButton>
      </form>
      <p className="mt-4 text-xs leading-relaxed text-brand-ink/65">Sri Velavan Finance will save these details and may call you about your loan. See our <Link to="/policies/privacy" className="font-bold text-[#9E0A14] underline underline-offset-2">privacy policy</Link>.</p>
      {calc && from && <Link to={from} replace state={{ calc }} className="mt-4 inline-flex items-center gap-1 self-start text-sm font-semibold text-brand-ink/65 hover:text-brand-ink"><ArrowLeft className="h-4 w-4" />Back to loan details</Link>}
    </Shell>
  );
}

/** Signed in: open the calculator or sign out */
function SignedIn({ who }: { who: CalcLogin }) {
  const { logout } = useAuth();
  const nav = useNavigate();
  return (
    <Shell heading="Welcome" highlight={who.name} points={POINTS} title="You are signed in" subtitle={`+91 ${who.mobile}`}>
      <form className="mt-6" onSubmit={(e) => { e.preventDefault(); nav('/calculator'); }}><SubmitButton busy={false}>Open loan calculator</SubmitButton></form>
      <button type="button" onClick={logout} className="mt-5 inline-flex items-center justify-center gap-2 rounded-full px-6 py-2.5 text-[15px] font-bold text-brand-ink/75 ring-1 ring-brand-ink/20 transition hover:bg-brand-ink/5"><LogOut className="h-4 w-4" />Sign out</button>
    </Shell>
  );
}

export default function Login() {
  const { state } = useLocation() as { state?: { from?: string; calc?: CalcInputs } | null };
  const { customer, visitor, loading } = useAuth();
  if (state?.calc && state.from) return <SignIn from={state.from} calc={state.calc} />;
  if (loading) return <PageLoader />;
  if (customer) return <Navigate to="/dashboard" replace />;
  return visitor ? <SignedIn who={visitor} /> : <SignIn />;
}
