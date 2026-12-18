import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, Search } from 'lucide-react';
import { api, download } from '../lib/api';
import { STATUS, STATUS_OPTIONS, dt, inr, loanName } from '../lib/format';
import { Badge, ContactButtons, ErrorBox, Loading, PageHeader, Pager } from '../components/ui';
import { useToast } from '../context/Toast';

type Item = {
  id: string; referenceNo: string; type: string; category: string; subject: string | null; vehicleCondition: string | null; customerName: string; mobile: string;
  requestedAmount: number | null; monthlyEmi: number | null; tenureMonths: number | null; status: string; branch: string | null; createdAt: string;
};
type Data = { items: Item[]; total: number; pageSize: number };

const Amount = ({ e }: { e: Item }) => (
  <>
    <p className="font-semibold tabular-nums">{inr(e.requestedAmount)}</p>
    {e.monthlyEmi != null && <p className="text-xs tabular-nums text-slate-500">EMI {inr(e.monthlyEmi)} × {e.tenureMonths} months</p>}
  </>
);

export default function Enquiries() {
  const [sp, setSp] = useSearchParams();
  const toast = useToast();
  const q = Object.fromEntries(sp.entries());
  const page = Number(q.page || 1);
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [branches, setBranches] = useState<{ id: string; name: string }[]>([]);
  const [search, setSearch] = useState(q.q ?? '');

  useEffect(() => { api<{ branches: { id: string; name: string }[] }>('/admin/branches').then((r) => setBranches(r.branches)).catch(() => {}); }, []);
  useEffect(() => {
    let alive = true;
    setData(null); setErr(null);
    api<Data>('/admin/enquiries', { query: { ...q, pageSize: 20 } }).then((r) => { if (alive) setData(r); }).catch((e) => { if (alive) setErr(e.message); });
    return () => { alive = false; };
  }, [sp]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); if (k !== 'page') n.delete('page'); setSp(n); };
  return (
    <>
      <PageHeader title="Enquiries" subtitle="Everyone who asked for a loan. Click a name to see the full details."
        actions={<button className="btn-secondary" onClick={() => download('/admin/enquiries/export.csv', q, 'enquiries.csv').catch((e) => toast('err', e.message))}><Download className="h-4 w-4" />Export CSV</button>} />
      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-6">
        <form className="relative sm:col-span-6 lg:col-span-2" onSubmit={(e) => { e.preventDefault(); set('q', search.trim()); }}>
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input className="input pl-9" placeholder="Name, mobile or reference number" aria-label="Search name, mobile or reference number" value={search} onChange={(e) => setSearch(e.target.value)} />
        </form>
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 sm:col-span-3 lg:col-span-2"><span className="w-9 shrink-0">From</span><input type="date" className="input min-w-0" value={q.from ?? ''} onChange={(e) => set('from', e.target.value)} /></label>
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 sm:col-span-3 lg:col-span-2"><span className="w-9 shrink-0">To</span><input type="date" className="input min-w-0" value={q.to ?? ''} onChange={(e) => set('to', e.target.value)} /></label>
        <select className="input sm:col-span-2" value={q.status ?? ''} onChange={(e) => set('status', e.target.value)} aria-label="Status">
          <option value="">All statuses</option>{STATUS_OPTIONS.map((k) => <option key={k} value={k}>{STATUS[k]}</option>)}
        </select>
        <select className="input sm:col-span-2" value={q.type ?? ''} onChange={(e) => set('type', e.target.value)} aria-label="Loan type">
          <option value="">All loan types</option><option value="AUTO">Vehicle loan</option><option value="GOLD">Gold / silver loan</option><option value="GENERAL">Contact form</option>
        </select>
        <select className="input sm:col-span-2" value={q.branchId ?? ''} onChange={(e) => set('branchId', e.target.value)} aria-label="Branch">
          <option value="">All branches</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </div>
      {err && <ErrorBox>{err}</ErrorBox>}
      <div className="card overflow-hidden">
        {!data ? (err ? null : <Loading />) : (
          <>
            {data.items.length === 0 && <p className="px-4 py-12 text-center text-slate-500">No enquiries match these filters.</p>}
            {data.items.length > 0 && (
              <div className="hidden overflow-x-auto xl:block">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50"><tr>
                    <th className="th">Date</th><th className="th">Customer</th><th className="th">Loan</th><th className="th text-right">Amount</th><th className="th">Branch</th><th className="th">Status</th>
                  </tr></thead>
                  <tbody>
                    {data.items.map((e) => (
                      <tr key={e.id} className="border-t border-slate-100 hover:bg-slate-50">
                        <td className="td min-w-[100px] !whitespace-normal text-slate-500">{dt(e.createdAt)}</td>
                        <td className="td">
                          <Link to={`/enquiries/${e.id}`} className="font-semibold text-brand-red hover:underline">{e.customerName}</Link>
                          <div className="mt-1 flex items-center gap-2"><span className="tabular-nums text-slate-600">{e.mobile}</span><ContactButtons mobile={e.mobile} name={e.customerName} /></div>
                        </td>
                        <td className="td !whitespace-normal font-medium">{loanName(e)}</td>
                        <td className="td text-right"><Amount e={e} /></td>
                        <td className="td !whitespace-normal">{e.branch ?? '—'}</td>
                        <td className="td"><Badge value={e.status} label={STATUS[e.status]} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <ul className="divide-y divide-slate-100 xl:hidden">
              {data.items.map((e) => (
                <li key={e.id} className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0"><Link to={`/enquiries/${e.id}`} className="break-words font-semibold text-brand-red">{e.customerName}</Link><p className="text-xs text-slate-500">{dt(e.createdAt)}</p></div>
                    <Badge value={e.status} label={STATUS[e.status]} />
                  </div>
                  <div className="flex items-start justify-between gap-3 text-sm">
                    <div className="min-w-0"><p className="font-medium">{loanName(e)}</p>{e.branch && <p className="text-xs text-slate-500">{e.branch}</p>}</div>
                    {e.requestedAmount != null && <div className="shrink-0 text-right"><Amount e={e} /></div>}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm tabular-nums">{e.mobile}</span><ContactButtons mobile={e.mobile} name={e.customerName} /></div>
                </li>
              ))}
            </ul>
            <Pager page={page} pageSize={data.pageSize} total={data.total} onPage={(p) => set('page', String(p))} />
          </>
        )}
      </div>
    </>
  );
}
