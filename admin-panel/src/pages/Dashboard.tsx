import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, FileText, Car, Gem, Clock, CheckCircle2, Building2, Coins, Settings2, Plus, ClipboardCheck } from 'lucide-react';
import { api } from '../lib/api';
import { STATUS, STATUS_OPTIONS, dt, inr, inr2, loanName } from '../lib/format';
import { Badge, Loading, PageHeader, ErrorBox } from '../components/ui';
import { useAuth } from '../context/Auth';

type D = {
  cards: Record<string, number>;
  rates: { GOLD_22K: { ratePerGram: number; effectiveAt: string } | null; SILVER: { ratePerGram: number; effectiveAt: string } | null };
  byStatus: Record<string, number>; last7Days: { day: string; count: number }[];
  recentEnquiries: { id: string; referenceNo: string; customerName: string; mobile: string; type: string; category: string; subject: string | null; vehicleCondition: string | null; requestedAmount: number | null; status: string; branch: string | null; createdAt: string }[];
};

export default function Dashboard() {
  const { admin, can } = useAuth();
  const [d, setD] = useState<D | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api<D>('/admin/dashboard').then(setD).catch((e) => setErr(e.message)); }, []);
  if (err) return <ErrorBox>{err}</ErrorBox>;
  if (!d) return <Loading />;
  const cards = [
    { k: 'totalCustomers', l: 'Total Customers', I: Users, to: '/customers' },
    { k: 'totalEnquiries', l: 'Total Enquiries', I: FileText, to: '/enquiries' },
    { k: 'autoEnquiries', l: 'Auto Finance Enquiries', I: Car, to: '/enquiries?type=AUTO' },
    { k: 'goldEnquiries', l: 'Gold Loan Enquiries', I: Gem, to: '/enquiries?type=GOLD' },
    { k: 'newEnquiries', l: 'New Enquiries', I: Clock, to: '/enquiries?status=SUBMITTED', hi: true },
    { k: 'approvedEnquiries', l: 'Approved Enquiries', I: CheckCircle2, to: '/enquiries?status=APPROVED' },
    { k: 'totalBranches', l: 'Total Branches', I: Building2, to: '/branches' },
  ];
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(Date.now() + 330 * 60000 - (6 - i) * 86400000).toISOString().slice(0, 10);
    return { day, count: d.last7Days.find((x) => x.day === day)?.count ?? 0 };
  });
  const max = Math.max(1, ...days.map((x) => x.count));
  return (
    <>
      <PageHeader title={`Welcome, ${admin?.name}`} subtitle="Here is what is happening today." />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        {cards.map((c) => (
          <Link key={c.k} to={c.to} className={`card p-4 transition hover:border-brand-red/40 hover:shadow-sm ${c.hi && d.cards[c.k] > 0 ? 'border-amber-300 bg-amber-50/60' : ''}`}>
            <c.I className={`h-5 w-5 ${c.hi ? 'text-amber-600' : 'text-brand-red'}`} />
            <p className="mt-3 text-2xl font-extrabold">{d.cards[c.k]}</p>
            <p className="text-xs font-semibold text-slate-500">{c.l}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="card p-5">
          <div className="flex items-center justify-between"><h2 className="font-bold">Published rates</h2>{can('rates.manage') && <Link to="/rates" className="text-xs font-semibold text-brand-red">Update</Link>}</div>
          <div className="mt-4 space-y-3">
            {(['GOLD_22K', 'SILVER'] as const).map((m) => (
              <div key={m} className={`rounded-lg p-3 ${m === 'GOLD_22K' ? 'bg-brand-sand' : 'bg-slate-50'}`}>
                <p className="text-xs font-semibold text-slate-500">{m === 'GOLD_22K' ? 'Gold 22K' : 'Silver'} per gram</p>
                <p className="text-xl font-extrabold">{d.rates[m] ? inr2(d.rates[m]!.ratePerGram) : <span className="text-red-600">Not published</span>}</p>
                {d.rates[m] && <p className="text-xs text-slate-500">Effective {dt(d.rates[m]!.effectiveAt)}</p>}
              </div>
            ))}
          </div>
        </div>
        <div className="card p-5">
          <h2 className="font-bold">Quick actions</h2>
          <div className="mt-4 grid gap-2">
            {can('rates.manage') && <Link to="/rates?metal=GOLD_22K" className="btn-yellow justify-start"><Coins className="h-4 w-4" />Update Gold Rate</Link>}
            {can('rates.manage') && <Link to="/rates?metal=SILVER" className="btn-secondary justify-start"><Coins className="h-4 w-4" />Update Silver Rate</Link>}
            {can('settings.manage') && <Link to="/auto-settings" className="btn-secondary justify-start"><Settings2 className="h-4 w-4" />Manage Auto Finance Rates</Link>}
            {can('branch.manage') && <Link to="/branches?new=1" className="btn-secondary justify-start"><Plus className="h-4 w-4" />Add Branch</Link>}
            <Link to="/enquiries?status=SUBMITTED" className="btn-primary justify-start"><ClipboardCheck className="h-4 w-4" />Review Enquiries</Link>
          </div>
        </div>
        <div className="card p-5">
          <h2 className="font-bold">Enquiries – last 7 days</h2>
          <div className="mt-4 flex h-32 items-end gap-2">
            {days.map((x) => (
              <div key={x.day} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-xs font-bold">{x.count}</span>
                <div className="w-full max-w-[28px] rounded-t bg-brand-red" style={{ height: `${Math.max(2, (x.count / max) * 90)}px` }} />
                <span className="text-[10px] text-slate-500">{x.day.slice(8)}/{x.day.slice(5, 7)}</span>
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5">{STATUS_OPTIONS.map((o) => ({ o, c: Object.entries(d.byStatus).reduce((sum, [s, c]) => sum + (STATUS[s] === STATUS[o] ? c : 0), 0) })).filter((x) => x.c > 0).map(({ o, c }) => <Badge key={o} value={o} label={`${STATUS[o]} ${c}`} />)}</div>
        </div>
      </div>

      <div className="card mt-6 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4"><h2 className="font-bold">Recent enquiries</h2><Link to="/enquiries" className="text-sm font-semibold text-brand-red">View all</Link></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50"><tr><th className="th">Reference</th><th className="th">Customer</th><th className="th">Loan</th><th className="th text-right">Amount</th><th className="th">Branch</th><th className="th">Status</th><th className="th">Submitted</th></tr></thead>
            <tbody>
              {d.recentEnquiries.map((e) => (
                <tr key={e.id} className="border-t border-slate-100 hover:bg-slate-50">
                  <td className="td"><Link to={`/enquiries/${e.id}`} className="font-semibold text-brand-red hover:underline">{e.referenceNo}</Link></td>
                  <td className="td"><p className="font-semibold">{e.customerName}</p><p className="text-xs text-slate-500">{e.mobile}</p></td>
                  <td className="td">{loanName(e)}</td>
                  <td className="td text-right font-semibold">{inr(e.requestedAmount)}</td>
                  <td className="td">{e.branch ?? '—'}</td>
                  <td className="td"><Badge value={e.status} label={STATUS[e.status]} /></td>
                  <td className="td text-slate-500">{dt(e.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
