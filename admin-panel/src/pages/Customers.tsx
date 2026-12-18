import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { FOLLOW_UP, STATUS, d, dt, inr, loanName, type Loan } from '../lib/format';
import { Badge, ContactButtons, ErrorBox, Loading, PageHeader, Pager } from '../components/ui';
import { useAuth } from '../context/Auth';
import { useToast } from '../context/Toast';

type LastLoan = Loan & { amount: number | null; monthlyEmi: number | null; tenureMonths: number | null };
type C = { id: string; name: string | null; mobile: string; kind: 'ENQUIRY' | 'EMI' | 'SIGNIN'; lastLoan: LastLoan | null; totalEnquiries: number; followUp: string; lastSeenAt: string };
type Data = { items: C[]; total: number; pageSize: number };

const KIND: Record<C['kind'], { label: string; cls: string }> = {
  ENQUIRY: { label: 'Sent enquiry', cls: 'bg-red-50 text-brand-red ring-red-200' },
  EMI: { label: 'Checked EMI', cls: 'bg-amber-50 text-amber-800 ring-amber-200' },
  SIGNIN: { label: 'Signed in only', cls: 'bg-slate-100 text-slate-600 ring-slate-200' },
};
const FOLLOW_CLS: Record<string, string> = {
  TO_CALL: 'border-amber-300 bg-amber-50 text-amber-900', INTERESTED: 'border-emerald-300 bg-emerald-50 text-emerald-800', NOT_INTERESTED: 'border-slate-300 bg-slate-100 text-slate-600',
};

const Kind = ({ kind }: { kind: C['kind'] }) => <span className={`inline-flex shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${KIND[kind].cls}`}>{KIND[kind].label}</span>;

const LoanCell = ({ loan }: { loan: LastLoan | null }) => !loan ? <span className="text-slate-400">—</span> : (
  <>
    <p className="font-medium">{loanName(loan)}</p>
    {loan.amount != null && <p className="text-xs tabular-nums text-slate-500">{inr(loan.amount)}{loan.monthlyEmi != null && `, EMI ${inr(loan.monthlyEmi)}`}</p>}
  </>
);

/** Saves as soon as a choice is made */
function FollowUp({ id, name, value, onSaved }: { id: string; name: string; value: string; onSaved: (v: string) => void }) {
  const { can } = useAuth(); const toast = useToast();
  const [busy, setBusy] = useState(false);
  const save = async (followUp: string) => {
    setBusy(true);
    try { await api(`/admin/customers/${id}/follow-up`, { method: 'PATCH', body: { followUp } }); onSaved(followUp); toast('ok', `${name}: ${FOLLOW_UP[followUp]}`); }
    catch (x) { toast('err', (x as ApiError).message); } finally { setBusy(false); }
  };
  return (
    <select className={`rounded-lg border px-2 py-1.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-brand-red/15 ${FOLLOW_CLS[value]}`} value={value} disabled={busy || !can('enquiry.note')}
      onChange={(e) => save(e.target.value)} aria-label={`Follow-up for ${name}`}>
      {Object.entries(FOLLOW_UP).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
    </select>
  );
}

export function Customers() {
  const [sp, setSp] = useSearchParams();
  const q = Object.fromEntries(sp.entries());
  const page = Number(q.page || 1);
  const [search, setSearch] = useState(q.q ?? '');
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setData(null); setErr(null);
    api<Data>('/admin/customers', { query: { ...q, pageSize: 20 } }).then((r) => { if (alive) setData(r); }).catch((e) => { if (alive) setErr(e.message); });
    return () => { alive = false; };
  }, [sp]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); if (k !== 'page') n.delete('page'); setSp(n); };
  const saved = (id: string) => (followUp: string) => setData((x) => x && { ...x, items: x.items.map((c) => c.id === id ? { ...c, followUp } : c) });
  const nameOf = (c: C) => c.name || 'No name';
  return (
    <>
      <PageHeader title="Customers" subtitle="Everyone who signed in, checked an EMI or sent an enquiry. Mobile numbers are not checked by OTP." />
      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <form className="relative sm:col-span-2" onSubmit={(e) => { e.preventDefault(); set('q', search.trim()); }}>
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input className="input pl-9" placeholder="Name or mobile" aria-label="Search name or mobile" value={search} onChange={(e) => setSearch(e.target.value)} />
        </form>
        <select className="input" value={q.kind ?? ''} onChange={(e) => set('kind', e.target.value)} aria-label="Type">
          <option value="">All customers</option>{Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select className="input" value={q.followUp ?? ''} onChange={(e) => set('followUp', e.target.value)} aria-label="Follow-up">
          <option value="">All follow-ups</option>{Object.entries(FOLLOW_UP).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>
      {err && <ErrorBox>{err}</ErrorBox>}
      <div className="card overflow-hidden">{!data ? (err ? null : <Loading />) : (<>
        {data.items.length === 0 && <p className="px-4 py-12 text-center text-slate-500">{q.q || q.kind || q.followUp ? 'No customers match these filters.' : 'No customers yet.'}</p>}
        {data.items.length > 0 && (
          <div className="hidden overflow-x-auto xl:block"><table className="w-full text-sm">
            <thead className="bg-slate-50"><tr><th className="th">Customer</th><th className="th">Type</th><th className="th">Last loan viewed</th><th className="th text-center">Enquiries</th><th className="th">Follow-up</th><th className="th">Last seen</th></tr></thead>
            <tbody>{data.items.map((c) => (
              <tr key={c.id} className="border-t border-slate-100 hover:bg-slate-50">
                <td className="td">
                  <Link to={`/customers/${c.id}`} className="font-semibold text-brand-red hover:underline">{nameOf(c)}</Link>
                  <div className="mt-1 flex items-center gap-2"><span className="tabular-nums text-slate-600">{c.mobile}</span><ContactButtons mobile={c.mobile} name={c.name} /></div>
                </td>
                <td className="td"><Kind kind={c.kind} /></td>
                <td className="td"><LoanCell loan={c.lastLoan} /></td>
                <td className="td text-center font-semibold">{c.totalEnquiries}</td>
                <td className="td"><FollowUp id={c.id} name={nameOf(c)} value={c.followUp} onSaved={saved(c.id)} /></td>
                <td className="td min-w-[100px] !whitespace-normal text-slate-500">{dt(c.lastSeenAt)}</td>
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <ul className="divide-y divide-slate-100 xl:hidden">{data.items.map((c) => (
          <li key={c.id} className="space-y-2.5 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0"><Link to={`/customers/${c.id}`} className="break-words font-semibold text-brand-red">{nameOf(c)}</Link><p className="text-xs text-slate-500">{dt(c.lastSeenAt)}</p></div>
              <Kind kind={c.kind} />
            </div>
            {c.lastLoan && <div className="text-sm"><LoanCell loan={c.lastLoan} /></div>}
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm tabular-nums">{c.mobile}</span><ContactButtons mobile={c.mobile} name={c.name} /></div>
            <div className="flex items-center justify-between gap-2"><span className="text-xs text-slate-500">Enquiries: <b className="text-slate-700">{c.totalEnquiries}</b></span><FollowUp id={c.id} name={nameOf(c)} value={c.followUp} onSaved={saved(c.id)} /></div>
          </li>
        ))}</ul>
        <Pager page={page} pageSize={data.pageSize} total={data.total} onPage={(p) => set('page', String(p))} /></>)}
      </div>
    </>
  );
}

type Calc = { id: string; name: string; category: string; vehicleCondition: string | null; vehiclePrice: number; downPayment: number; financeAmount: number; tenureMonths: number; monthlyEmi: number; updatedAt: string };
type Enq = Loan & { id: string; referenceNo: string; status: string; requestedAmount: number | null; monthlyEmi: number | null; tenureMonths: number | null; branch: string | null; createdAt: string };
type CD = { id: string; name: string | null; mobile: string; email: string | null; followUp: string; firstSeenAt: string; lastSeenAt: string; calculations: Calc[]; enquiries: Enq[] };

const Figure = ({ label, children }: { label: string; children: string }) => <div><dt className="text-xs text-slate-500">{label}</dt><dd className="font-semibold tabular-nums">{children}</dd></div>;

export function CustomerDetail() {
  const { id } = useParams();
  const [c, setC] = useState<CD | null>(null); const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api<{ customer: CD }>(`/admin/customers/${id}`).then((r) => setC(r.customer)).catch((e) => setErr(e.message)); }, [id]);
  if (err) return <ErrorBox>{err}</ErrorBox>;
  if (!c) return <Loading />;
  const name = c.name || 'No name';
  return (
    <>
      <Link to="/customers" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-slate-800"><ArrowLeft className="h-4 w-4" />All customers</Link>
      <div className="card mb-6 flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-bold">{name}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2"><span className="tabular-nums text-slate-600">+91 {c.mobile}</span><ContactButtons mobile={c.mobile} name={c.name} /></div>
          {c.email && <p className="mt-1.5 break-all text-sm text-slate-500">{c.email}</p>}
          <p className="mt-1.5 text-xs text-slate-500">First seen {d(c.firstSeenAt)}, last seen {dt(c.lastSeenAt)}</p>
        </div>
        <div><p className="label">Follow-up</p><FollowUp id={c.id} name={name} value={c.followUp} onSaved={(followUp) => setC({ ...c, followUp })} /></div>
      </div>

      <section className="card mb-6">
        <h2 className="px-5 pt-4 font-bold">EMI calculations ({c.calculations.length})</h2>
        {c.calculations.length === 0 ? <p className="px-5 pb-5 pt-2 text-sm text-slate-500">No EMI worked out yet.</p> : (
          <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100">{c.calculations.map((l) => (
            <li key={l.id} className="px-5 py-4 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="font-semibold">{loanName({ type: 'AUTO', category: l.category, vehicleCondition: l.vehicleCondition })}</p>
                <p className="text-xs text-slate-500">{l.name !== c.name && `Entered as ${l.name}, `}{dt(l.updatedAt)}</p>
              </div>
              <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-5">
                <Figure label="Vehicle price">{inr(l.vehiclePrice)}</Figure><Figure label="Down payment">{inr(l.downPayment)}</Figure>
                <Figure label="Loan amount">{inr(l.financeAmount)}</Figure><Figure label="Months">{String(l.tenureMonths)}</Figure><Figure label="EMI">{inr(l.monthlyEmi)}</Figure>
              </dl>
            </li>
          ))}</ul>
        )}
      </section>

      <section className="card">
        <h2 className="px-5 pt-4 font-bold">Enquiries ({c.enquiries.length})</h2>
        {c.enquiries.length === 0 ? <p className="px-5 pb-5 pt-2 text-sm text-slate-500">No enquiry sent yet.</p> : (
          <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100">{c.enquiries.map((e) => (
            <li key={e.id} className="flex items-start justify-between gap-x-6 px-5 py-4 text-sm">
              <div className="min-w-0">
                <Link className="font-semibold text-brand-red hover:underline" to={`/enquiries/${e.id}`}>{loanName(e)}</Link>
                {e.requestedAmount != null && <p className="mt-0.5 tabular-nums">{inr(e.requestedAmount)}{e.monthlyEmi != null && `, EMI ${inr(e.monthlyEmi)} × ${e.tenureMonths} months`}</p>}
                <p className="mt-0.5 text-xs text-slate-500">{e.referenceNo}{e.branch && `, ${e.branch}`}, {dt(e.createdAt)}</p>
              </div>
              <Badge value={e.status} label={STATUS[e.status]} />
            </li>
          ))}</ul>
        )}
      </section>
    </>
  );
}
