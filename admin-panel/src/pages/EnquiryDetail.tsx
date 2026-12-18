import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, XCircle, PhoneCall, Flag, RotateCcw, ShieldCheck, ShieldAlert, Send } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { PROCESSING, STATUS, dt, inr2, loanName } from '../lib/format';
import { Badge, ContactButtons, ErrorBox, Field, Loading, Modal, Spinner } from '../components/ui';
import { useAuth } from '../context/Auth';
import { useToast } from '../context/Toast';

type Step = { label: string; formula?: string; value: number | string; unit?: string };
type Calc = Record<string, unknown> & { steps?: Step[] };
type Detail = {
  enquiry: {
    id: string; referenceNo: string; type: string; category: string; customerName: string; mobile: string; email: string | null; message: string | null;
    status: string; processingStatus: string; adminResponse: string | null; requestedAmount: number | null; adminVerifiedAmount: number | null; createdAt: string;
    subject: string | null; vehicleCondition: string | null; tenureMonths: number | null; monthlyEmi: number | null;
    inputs: Record<string, unknown>; branch: { name: string; phone: string } | null; customer: { id: string; isVerified: boolean } | null;
    reviewedBy: { name: string } | null; reviewedAt: string | null; approvedBy: { name: string } | null; approvedAt: string | null;
    notes: { id: string; note: string; admin: string; createdAt: string }[];
    events: { id: string; action: string; actorName: string | null; actorType: string; fromStatus: string | null; toStatus: string | null; createdAt: string; details: Record<string, unknown> | null }[];
  };
  verification: {
    customerCalculation: Calc | null; systemCalculation: Calc | null; snapshotRecalculation: Calc | null; snapshotRecalculationError: string | null; snapshotIntegrityOk: boolean | null;
    currentRateRecalculation: Calc | null; currentRateRecalculationError: string | null; rateSnapshot: Record<string, unknown> | null;
    comparison: { field: string; label: string; customer: number | null; system: number | null; difference: number | null; matches: boolean | null }[];
    summary: { customerSubmittedAmount: number | null; systemRecalculatedAmount: number | null; adminVerifiedAmount: number | null; requestedAmount: number | null; differenceCustomerVsSystem: number | null; differenceAdminVsSystem: number | null };
  };
};

const fmt = (s: Step) => typeof s.value === 'string' ? s.value : s.unit === 'INR' ? inr2(s.value) : s.unit === '%' ? `${s.value}%` : s.unit === 'g' ? `${s.value} g` : s.unit === 'months' ? `${s.value} months` : String(s.value);
const AMOUNT_FIELDS = new Set(['vehiclePrice', 'downPayment', 'financeAmount', 'interestAmount', 'monthlyEmi', 'totalRepayment', 'processingFee', 'ratePerGram', 'estimatedMetalValue', 'eligibleLoanAmount', 'netAmountPayable']);

type Action = 'CONTACT_CUSTOMER' | 'APPROVE' | 'REJECT' | 'COMPLETE' | 'REOPEN';
const ACTIONS: Record<Action, { label: string; icon: typeof CheckCircle2; cls: string; perm: string; from: string[]; needsResponse?: boolean; needsAmount?: boolean }> = {
  CONTACT_CUSTOMER: { label: 'Mark as called', icon: PhoneCall, cls: 'btn-primary', perm: 'enquiry.review', from: ['SUBMITTED', 'UNDER_REVIEW'] },
  APPROVE: { label: 'Approve', icon: CheckCircle2, cls: 'btn bg-emerald-600 text-white hover:bg-emerald-700', perm: 'enquiry.approve', from: ['SUBMITTED', 'UNDER_REVIEW', 'MORE_INFO_REQUESTED', 'CONTACT_CUSTOMER'], needsAmount: true },
  REJECT: { label: 'Reject', icon: XCircle, cls: 'btn-danger', perm: 'enquiry.approve', from: ['SUBMITTED', 'UNDER_REVIEW', 'MORE_INFO_REQUESTED', 'CONTACT_CUSTOMER', 'APPROVED'], needsResponse: true },
  COMPLETE: { label: 'Mark completed', icon: Flag, cls: 'btn-secondary', perm: 'enquiry.approve', from: ['APPROVED'] },
  REOPEN: { label: 'Reopen', icon: RotateCcw, cls: 'btn-secondary', perm: 'enquiry.approve', from: ['REJECTED'] },
};

function CalcColumn({ title, calc, error, tone }: { title: string; calc: Calc | null; error?: string | null; tone: string }) {
  return (
    <div className={`rounded-lg border p-4 ${tone}`}>
      <h3 className="text-sm font-bold">{title}</h3>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
      {!calc && !error && <p className="mt-2 text-xs text-slate-500">Not available</p>}
      {calc?.steps ? (
        <table className="mt-2 w-full text-xs"><tbody>
          {calc.steps.map((s, i) => <tr key={i} className="border-t border-slate-200/70"><td className="py-1.5 pr-2 text-slate-600">{s.label}</td><td className="py-1.5 text-right font-semibold tabular-nums">{fmt(s)}</td></tr>)}
        </tbody></table>
      ) : calc ? (
        <table className="mt-2 w-full text-xs"><tbody>
          {Object.entries(calc).filter(([, v]) => typeof v === 'number' || typeof v === 'string').slice(0, 14).map(([k, v]) => (
            <tr key={k} className="border-t border-slate-200/70"><td className="py-1.5 text-slate-600">{k}</td><td className="py-1.5 text-right font-semibold">{typeof v === 'number' && AMOUNT_FIELDS.has(k) ? inr2(v) : String(v)}</td></tr>
          ))}
        </tbody></table>
      ) : null}
    </div>
  );
}

export default function EnquiryDetail() {
  const { id } = useParams();
  const { can } = useAuth();
  const toast = useToast();
  const [d, setD] = useState<Detail | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [form, setForm] = useState({ amount: '', response: '', note: '' });
  const [busy, setBusy] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [verified, setVerified] = useState('');

  const load = useCallback(() => {
    api<Detail>(`/admin/enquiries/${id}`).then((r) => { setD(r); setVerified(r.enquiry.adminVerifiedAmount != null ? String(r.enquiry.adminVerifiedAmount) : ''); }).catch((e) => setErr(e.message));
  }, [id]);
  useEffect(load, [load]);

  if (err) return <ErrorBox>{err}</ErrorBox>;
  if (!d) return <Loading />;
  const e = d.enquiry; const v = d.verification; const s = v.summary;

  const open = (a: Action) => {
    setAction(a); setFormErr(null);
    setForm({ amount: verified || (s.systemRecalculatedAmount != null ? String(s.systemRecalculatedAmount) : ''), response: '', note: '' });
  };
  const submitAction = async () => {
    if (!action) return;
    setBusy(true); setFormErr(null);
    try {
      await api(`/admin/enquiries/${e.id}/review`, { body: {
        action, ...(ACTIONS[action].needsAmount && form.amount ? { adminVerifiedAmount: Number(form.amount) } : {}),
        ...(form.response ? { adminResponse: form.response } : {}), ...(form.note ? { note: form.note } : {}),
      } });
      toast('ok', { CONTACT_CUSTOMER: 'Marked as called', APPROVE: 'Enquiry approved', REJECT: 'Enquiry rejected', COMPLETE: 'Enquiry completed', REOPEN: 'Enquiry reopened' }[action]); setAction(null); load();
    } catch (x) { setFormErr((x as ApiError).message); } finally { setBusy(false); }
  };
  const saveVerified = async () => {
    try { await api(`/admin/enquiries/${e.id}/verified-amount`, { method: 'PATCH', body: { adminVerifiedAmount: Number(verified) } }); toast('ok', 'Verified amount saved'); load(); }
    catch (x) { toast('err', (x as ApiError).message); }
  };
  const addNote = async () => {
    if (!note.trim()) return;
    try { await api(`/admin/enquiries/${e.id}/notes`, { body: { note } }); setNote(''); toast('ok', 'Note added'); load(); }
    catch (x) { toast('err', (x as ApiError).message); }
  };
  const setProcessing = async (p: string) => {
    try { await api(`/admin/enquiries/${e.id}/processing`, { method: 'PATCH', body: { processingStatus: p } }); toast('ok', 'Loan processing status updated'); load(); }
    catch (x) { toast('err', (x as ApiError).message); }
  };

  const available = (Object.keys(ACTIONS) as Action[]).filter((a) => ACTIONS[a].from.includes(e.status) && can(ACTIONS[a].perm));
  const lockedForStaff = (Object.keys(ACTIONS) as Action[]).some((a) => ACTIONS[a].from.includes(e.status) && !can(ACTIONS[a].perm));
  const diff = s.differenceCustomerVsSystem;

  return (
    <>
      <Link to="/enquiries" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-slate-800"><ArrowLeft className="h-4 w-4" />All enquiries</Link>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold">{e.referenceNo}</h1><Badge value={e.status} label={STATUS[e.status]} /></div>
          <p className="mt-1 text-slate-500">{loanName(e)}, submitted {dt(e.createdAt)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {available.map((a) => { const A = ACTIONS[a]; return <button key={a} className={A.cls} onClick={() => open(a)}><A.icon className="h-4 w-4" />{A.label}</button>; })}
        </div>
      </div>
      {lockedForStaff && <p className="mb-4 rounded-lg bg-slate-100 px-4 py-2 text-xs text-slate-600">Approve, reject and complete actions are available to authorised administrators only.</p>}

      {/* Four-way verification summary */}
      {e.type !== 'GENERAL' && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card p-4"><p className="text-xs font-semibold text-slate-500">1. Customer submitted calculation</p><p className="mt-1 text-xl font-extrabold">{inr2(s.customerSubmittedAmount)}</p><p className="text-xs text-slate-400">As shown in the customer's browser</p></div>
          <div className="card border-brand-red/30 p-4"><p className="text-xs font-semibold text-slate-500">2. System recalculated amount</p><p className="mt-1 text-xl font-extrabold text-brand-red">{inr2(s.systemRecalculatedAmount)}</p>
            {/* true = matches, false = recalculation from the frozen snapshot DIFFERS (needs attention), null = could not be checked */}
            <p className={`mt-0.5 flex items-center gap-1 text-xs font-semibold ${v.snapshotIntegrityOk === true ? 'text-emerald-600' : v.snapshotIntegrityOk === false ? 'text-red-600' : 'text-amber-600'}`}>{v.snapshotIntegrityOk ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}{v.snapshotIntegrityOk === true ? 'Re-verified from rate snapshot' : v.snapshotIntegrityOk === false ? 'Snapshot recalculation does NOT match – check before approving' : 'Snapshot check unavailable'}</p></div>
          <div className="card bg-brand-sand p-4"><p className="text-xs font-semibold text-slate-500">3. Admin verified amount</p>
            <div className="mt-1 flex gap-2"><input className="input font-bold" type="number" min={0} value={verified} onChange={(x) => setVerified(x.target.value)} placeholder="Enter amount" disabled={!can('enquiry.review')} aria-label="Admin verified amount" />
              {can('enquiry.review') && <button className="btn-primary btn-sm" onClick={saveVerified} disabled={!verified}>Save</button>}</div>
            {s.differenceAdminVsSystem != null && <p className="mt-1 text-xs text-slate-500">vs system: {inr2(s.differenceAdminVsSystem)}</p>}</div>
          <div className={`card p-4 ${diff ? 'border-red-300 bg-red-50' : 'bg-emerald-50'}`}><p className="text-xs font-semibold text-slate-500">4. Difference (customer − system)</p>
            <p className={`mt-1 text-xl font-extrabold ${diff ? 'text-red-700' : 'text-emerald-700'}`}>{diff == null ? '—' : diff === 0 ? 'No difference' : inr2(diff)}</p>
            {diff ? <p className="text-xs text-red-600">Browser figures differ – use the system amount.</p> : <p className="text-xs text-emerald-700">Customer figures match.</p>}</div>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-6">
          {e.type !== 'GENERAL' && (
            <section className="card p-5">
              <h2 className="font-bold">Field-by-field verification</h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50"><tr><th className="th">Item</th><th className="th text-right">Customer</th><th className="th text-right">System</th><th className="th text-right">Difference</th><th className="th"></th></tr></thead>
                  <tbody>{v.comparison.map((c) => (
                    <tr key={c.field} className="border-t border-slate-100">
                      <td className="td">{c.label}</td>
                      <td className="td text-right tabular-nums">{c.customer == null ? '—' : AMOUNT_FIELDS.has(c.field) ? inr2(c.customer) : c.customer}</td>
                      <td className="td text-right font-semibold tabular-nums">{c.system == null ? '—' : AMOUNT_FIELDS.has(c.field) ? inr2(c.system) : c.system}</td>
                      <td className={`td text-right tabular-nums ${c.difference ? 'font-semibold text-red-600' : 'text-slate-400'}`}>{c.difference == null ? '—' : c.difference}</td>
                      <td className="td">{c.matches == null ? null : c.matches ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <XCircle className="h-4 w-4 text-red-500" />}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
              <div className="mt-5 grid gap-3 lg:grid-cols-3">
                <CalcColumn title="Customer submitted" calc={v.customerCalculation} tone="border-slate-200 bg-slate-50" />
                <CalcColumn title="System (rates at submission)" calc={v.systemCalculation} tone="border-red-200 bg-red-50/40" />
                <CalcColumn title="With today's rates (for reference)" calc={v.currentRateRecalculation} error={v.currentRateRecalculationError} tone="border-amber-200 bg-amber-50/50" />
              </div>
              {v.rateSnapshot && (
                <details className="mt-4 text-xs"><summary className="cursor-pointer font-semibold text-slate-600">Rate snapshot frozen at submission</summary>
                  <pre className="mt-2 max-h-64 overflow-auto rounded-lg bg-slate-900 p-3 text-[11px] text-slate-100">{JSON.stringify(v.rateSnapshot, null, 2)}</pre></details>
              )}
            </section>
          )}

          <section className="card p-5">
            <h2 className="font-bold">Internal notes <span className="text-xs font-normal text-slate-400">(never shown to customer)</span></h2>
            {can('enquiry.note') && (
              <div className="mt-3 flex gap-2"><textarea className="input min-h-[60px]" value={note} onChange={(x) => setNote(x.target.value)} placeholder="Add a note for your team" />
                <button className="btn-primary self-start" onClick={addNote} disabled={!note.trim()}><Send className="h-4 w-4" />Add</button></div>
            )}
            <ul className="mt-4 space-y-3">
              {e.notes.length === 0 && <li className="text-sm text-slate-400">No notes yet.</li>}
              {e.notes.map((n) => <li key={n.id} className="rounded-lg bg-slate-50 p-3"><p className="whitespace-pre-line text-sm">{n.note}</p><p className="mt-1 text-xs text-slate-500">{n.admin}, {dt(n.createdAt)}</p></li>)}
            </ul>
          </section>
        </div>

        <aside className="min-w-0 space-y-6">
          <section className="card p-5">
            <h2 className="font-bold">Customer</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div><dt className="text-xs text-slate-500">Name</dt><dd className="font-semibold">{e.customerName}</dd></div>
              <div><dt className="text-xs text-slate-500">Loan asked for</dt><dd className="font-semibold">{loanName(e)}</dd></div>
              <div><dt className="text-xs text-slate-500">Mobile</dt><dd className="font-semibold">+91 {e.mobile}</dd><dd className="mt-1.5"><ContactButtons mobile={e.mobile} name={e.customerName} /></dd></div>
              {e.email && <div><dt className="text-xs text-slate-500">Email</dt><dd>{e.email}</dd></div>}
              <div><dt className="text-xs text-slate-500">Selected branch</dt><dd className="font-semibold">{e.branch?.name ?? '—'}</dd></div>
              <div><dt className="text-xs text-slate-500">Requested loan amount</dt><dd className="font-semibold">{inr2(e.requestedAmount)}</dd></div>
              {e.monthlyEmi != null && <div><dt className="text-xs text-slate-500">EMI</dt><dd className="font-semibold">{inr2(e.monthlyEmi)} × {e.tenureMonths} months</dd></div>}
              {e.message && <div><dt className="text-xs text-slate-500">Message</dt><dd className="whitespace-pre-line">{e.message}</dd></div>}
              {e.customer && <Link to={`/customers/${e.customer.id}`} className="inline-block pt-1 text-xs font-semibold text-brand-red">View customer history</Link>}
            </dl>
          </section>

          <section className="card p-5">
            <h2 className="font-bold">Review record</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div><dt className="text-xs text-slate-500">Last reviewed by</dt><dd>{e.reviewedBy ? `${e.reviewedBy.name}, ${dt(e.reviewedAt)}` : '—'}</dd></div>
              <div><dt className="text-xs text-slate-500">Approved by</dt><dd>{e.approvedBy ? `${e.approvedBy.name}, ${dt(e.approvedAt)}` : '—'}</dd></div>
              {e.adminResponse && <div><dt className="text-xs text-slate-500">{e.status === 'REJECTED' ? 'Reason for rejection' : 'Earlier message'}</dt><dd className="whitespace-pre-line">{e.adminResponse}</dd></div>}
            </dl>
          </section>

          <section className="card p-5">
            <h2 className="font-bold">Loan processing</h2>
            <p className="mt-1 text-xs text-slate-500">Separate from enquiry approval. Approval is not a disbursement.</p>
            <select className="input mt-3" value={e.processingStatus} onChange={(x) => setProcessing(x.target.value)}
              disabled={!can('enquiry.processing') || !['APPROVED', 'COMPLETED'].includes(e.status)} aria-label="Loan processing status">
              {Object.entries(PROCESSING).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            {!['APPROVED', 'COMPLETED'].includes(e.status) && <p className="mt-2 text-xs text-slate-400">Available after the enquiry is approved.</p>}
          </section>

          <section className="card p-5">
            <h2 className="font-bold">Timeline</h2>
            <ol className="mt-3 space-y-3 border-l-2 border-slate-100 pl-4">
              {e.events.map((ev) => (
                <li key={ev.id} className="relative text-sm">
                  <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-brand-red" />
                  <p className="font-semibold">{ev.action.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}{ev.toStatus && ev.action !== 'SUBMITTED' ? ` → ${STATUS[ev.toStatus] ?? PROCESSING[ev.toStatus] ?? ev.toStatus}` : ''}</p>
                  <p className="text-xs text-slate-500">{ev.actorName ?? ev.actorType}, {dt(ev.createdAt)}</p>
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>

      <Modal open={!!action} onClose={() => setAction(null)} title={action ? ACTIONS[action].label : ''}>
        {action && (
          <div className="space-y-4">
            {formErr && <ErrorBox>{formErr}</ErrorBox>}
            {ACTIONS[action].needsAmount && e.type !== 'GENERAL' && (
              <Field label="Admin verified amount (₹)" hint={`System amount: ${inr2(s.systemRecalculatedAmount)}`}>
                <input className="input text-lg font-bold" type="number" min={0} value={form.amount} onChange={(x) => setForm((f) => ({ ...f, amount: x.target.value }))} />
              </Field>
            )}
            {ACTIONS[action].needsResponse && (
              <Field label="Reason (required)" hint="The customer does not get a message. Call them to tell them.">
                <textarea className="input min-h-[80px]" value={form.response} onChange={(x) => setForm((f) => ({ ...f, response: x.target.value }))} />
              </Field>
            )}
            <Field label="Internal note (optional)"><textarea className="input min-h-[60px]" value={form.note} onChange={(x) => setForm((f) => ({ ...f, note: x.target.value }))} /></Field>
            <div className="flex justify-end gap-2">
              <button className="btn-secondary" onClick={() => setAction(null)}>Cancel</button>
              <button className={ACTIONS[action].cls} onClick={submitAction} disabled={busy}>{busy && <Spinner />}{ACTIONS[action].label}</button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
