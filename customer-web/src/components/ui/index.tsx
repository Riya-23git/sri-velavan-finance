import { Loader2, AlertCircle, CheckCircle2, Info } from 'lucide-react';
import type { ReactNode } from 'react';

/** Layout wrapper. Motion is intentionally reserved for the hero load and user-triggered changes. */
export function Reveal({ children, className }: { children: ReactNode; delay?: number; className?: string }) {
  return <div className={className}>{children}</div>;
}

export const Spinner = ({ className = 'h-5 w-5' }: { className?: string }) => <Loader2 className={`animate-spin ${className}`} aria-hidden />;

export function PageLoader() {
  return <div className="flex min-h-[50vh] items-center justify-center text-brand-red"><Spinner className="h-8 w-8" /></div>;
}

export function Alert({ kind = 'error', children }: { kind?: 'error' | 'success' | 'info'; children: ReactNode }) {
  const styles = { error: 'bg-red-50 text-red-800 border-red-200', success: 'bg-emerald-50 text-emerald-800 border-emerald-200', info: 'bg-brand-sand text-brand-ink border-brand-gold/30' }[kind];
  const Icon = kind === 'error' ? AlertCircle : kind === 'success' ? CheckCircle2 : Info;
  return <div role={kind === 'error' ? 'alert' : 'status'} className={`flex gap-3 rounded-2xl border p-4 text-sm ${styles}`}><Icon className="mt-0.5 h-5 w-5 shrink-0" /><div>{children}</div></div>;
}

export function Field({ label, error, children, hint, htmlFor }: { label: string; error?: string; hint?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div>
      <label className="field-label" htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? <p className="field-error">{error}</p> : hint ? <p className="mt-1 text-xs text-brand-ink/50">{hint}</p> : null}
    </div>
  );
}

const STATUS_STYLE: Record<string, string> = {
  SUBMITTED: 'bg-sky-50 text-sky-700 ring-sky-200', UNDER_REVIEW: 'bg-amber-50 text-amber-800 ring-amber-200',
  MORE_INFO_REQUESTED: 'bg-orange-50 text-orange-700 ring-orange-200', CONTACT_CUSTOMER: 'bg-violet-50 text-violet-700 ring-violet-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 ring-emerald-200', REJECTED: 'bg-red-50 text-red-700 ring-red-200', COMPLETED: 'bg-slate-100 text-slate-700 ring-slate-300',
};
export function StatusPill({ status, label }: { status: string; label: string }) {
  return <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ring-1 ${STATUS_STYLE[status] ?? 'bg-slate-100'}`}>{label}</span>;
}
