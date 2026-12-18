import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { dt } from '../lib/format';
import { ErrorBox, Loading, PageHeader, Pager } from '../components/ui';

type L = { id: string; actorType: string; actorName: string | null; action: string; entity: string; entityId: string | null; details: Record<string, unknown> | null; ip: string | null; createdAt: string };
export default function Audit() {
  const [page, setPage] = useState(1); const [entity, setEntity] = useState('');
  const [d, setD] = useState<{ items: L[]; total: number; pageSize: number } | null>(null); const [err, setErr] = useState<string | null>(null);
  useEffect(() => { setD(null); setErr(null); api<{ items: L[]; total: number; pageSize: number }>('/admin/audit-logs', { query: { page, entity, pageSize: 30 } }).then(setD).catch((e) => setErr(e.message)); }, [page, entity]);
  return (
    <>
      <PageHeader title="Audit Log" subtitle="Every login, approval, rate change and setting update – who did it and when." />
      <select className="input mb-4 w-60" value={entity} onChange={(e) => { setEntity(e.target.value); setPage(1); }} aria-label="Filter">
        <option value="">All activity</option>
        {['enquiry', 'metal_rate', 'auto_finance_setting', 'gold_loan_setting', 'branch', 'customer', 'site_setting', 'banner', 'admin_user'].map((x) => <option key={x} value={x}>{x.replace(/_/g, ' ')}</option>)}
      </select>
      {err && <ErrorBox>{err}</ErrorBox>}
      <div className="card overflow-hidden">{!d ? (err ? null : <Loading />) : (<>
        <div className="overflow-x-auto"><table className="w-full text-sm">
          <thead className="bg-slate-50"><tr><th className="th">When</th><th className="th">Who</th><th className="th">Action</th><th className="th">Record</th><th className="th">Details</th><th className="th">IP</th></tr></thead>
          <tbody>{d.items.map((l) => (
            <tr key={l.id} className="border-t border-slate-100 align-top">
              <td className="td text-slate-500">{dt(l.createdAt)}</td><td className="td font-semibold">{l.actorName ?? l.actorType}</td>
              <td className="td"><code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">{l.action}</code></td>
              <td className="td text-xs text-slate-500">{l.entity}</td>
              <td className="px-4 py-3 text-xs text-slate-500"><span className="line-clamp-2 max-w-md break-all">{l.details ? JSON.stringify(l.details) : ''}</span></td>
              <td className="td text-xs text-slate-400">{l.ip}</td>
            </tr>
          ))}</tbody></table></div>
        <Pager page={page} pageSize={d.pageSize} total={d.total} onPage={setPage} /></>)}
      </div>
    </>
  );
}
