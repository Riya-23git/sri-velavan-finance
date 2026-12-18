import { Loader2, MessageCircle, Phone, X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';

export const Spinner = ({ className = 'h-4 w-4' }: { className?: string }) => <Loader2 className={`animate-spin ${className}`} />;
export const Loading = () => <div className="flex h-60 items-center justify-center text-brand-red"><Spinner className="h-7 w-7" /></div>;

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-bold text-slate-900">{title}</h1>{subtitle && <p className="mt-1 text-slate-500">{subtitle}</p>}</div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Field({ label, error, hint, children, className }: { label: string; error?: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className ?? ''}`}>
      <span className="label">{label}</span>{children}
      {error ? <span className="mt-1 block text-xs font-medium text-red-600">{error}</span> : hint ? <span className="mt-1 block text-xs text-slate-400">{hint}</span> : null}
    </label>
  );
}

export function ErrorBox({ children }: { children: ReactNode }) {
  return <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{children}</div>;
}

const S: Record<string, string> = {
  SUBMITTED: 'bg-sky-50 text-sky-700 ring-sky-200', UNDER_REVIEW: 'bg-sky-50 text-sky-700 ring-sky-200', MORE_INFO_REQUESTED: 'bg-violet-50 text-violet-700 ring-violet-200',
  CONTACT_CUSTOMER: 'bg-violet-50 text-violet-700 ring-violet-200', APPROVED: 'bg-emerald-50 text-emerald-700 ring-emerald-200', REJECTED: 'bg-red-50 text-red-700 ring-red-200',
  COMPLETED: 'bg-slate-100 text-slate-700 ring-slate-300', PUBLISHED: 'bg-emerald-50 text-emerald-700 ring-emerald-200', DRAFT: 'bg-slate-100 text-slate-600 ring-slate-300',
  UNPUBLISHED: 'bg-red-50 text-red-700 ring-red-200', DISBURSED: 'bg-emerald-50 text-emerald-700 ring-emerald-200', SANCTIONED: 'bg-teal-50 text-teal-700 ring-teal-200',
};
export function Badge({ value, label }: { value: string; label?: string }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${S[value] ?? 'bg-slate-100 text-slate-600 ring-slate-200'}`}>{label ?? value}</span>;
}

/** Call and WhatsApp buttons for a customer's mobile number */
export function ContactButtons({ mobile, name }: { mobile: string; name?: string | null }) {
  const cls = 'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 transition';
  const who = name || mobile;
  return (
    <span className="inline-flex gap-1.5">
      <a href={`tel:+91${mobile}`} aria-label={`Call ${who}`} className={`${cls} bg-red-50 text-brand-red ring-red-200 hover:bg-red-100`}><Phone className="h-3.5 w-3.5" />Call</a>
      <a href={`https://wa.me/91${mobile}`} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${who}`} className={`${cls} bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100`}><MessageCircle className="h-3.5 w-3.5" />WhatsApp</a>
    </span>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:p-10" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} rounded-xl bg-white shadow-2xl`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="rounded p-1 text-slate-400 hover:bg-slate-100" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Pager({ page, pageSize, total, onPage }: { page: number; pageSize: number; total: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-sm text-slate-500">
      <span>{total === 0 ? 'No records' : `Showing ${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} of ${total}`}</span>
      <div className="flex gap-2">
        <button className="btn-secondary btn-sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
        <button className="btn-secondary btn-sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
      </div>
    </div>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 rounded-full transition ${checked ? 'bg-emerald-500' : 'bg-slate-300'}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${checked ? 'left-[22px]' : 'left-0.5'}`} />
      </button>{label}
    </label>
  );
}
