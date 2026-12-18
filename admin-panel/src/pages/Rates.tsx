import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { dt, inr2, istNow } from '../lib/format';
import { Badge, ErrorBox, Field, Loading, PageHeader, Pager, Spinner } from '../components/ui';
import { useToast } from '../context/Toast';

type Rate = { id: string; metal: 'GOLD_22K' | 'SILVER'; ratePerGram: number; effectiveAt: string; status: string; notes: string | null; publishedAt: string | null; createdAt: string; createdBy: string | null };
type R = { items: Rate[]; total: number; page: number; pageSize: number; current: Record<'GOLD_22K' | 'SILVER', Rate | null> };

function RateForm({ metal, current, onSaved }: { metal: 'GOLD_22K' | 'SILVER'; current: Rate | null; onSaved: () => void }) {
  const toast = useToast();
  const now = istNow();
  const [f, setF] = useState({ ratePerGram: '', effectiveDate: now.date, effectiveTime: now.time, status: 'PUBLISHED', notes: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const gold = metal === 'GOLD_22K';
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null);
    try {
      await api(`/admin/settings/rates${confirm ? '?confirm=1' : ''}`, { body: { metal, ...f, ratePerGram: Number(f.ratePerGram) } });
      toast('ok', `${gold ? 'Gold' : 'Silver'} rate ${f.status === 'PUBLISHED' ? 'published' : 'saved as draft'}`);
      setF((s) => ({ ...s, ratePerGram: '', notes: '' })); setConfirm(false); onSaved();
    } catch (x) {
      const ae = x as ApiError; setErr(ae.message);
      if ((ae.details as { requiresConfirm?: boolean } | undefined)?.requiresConfirm) setConfirm(true);
    } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className={`card p-5 ${gold ? 'border-brand-gold/40' : ''}`}>
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-lg font-bold">{gold ? 'Gold 22K' : 'Silver'} rate per gram</h2>
          <p className="text-xs text-slate-500">Current: <b className="text-slate-800">{current ? inr2(current.ratePerGram) : 'not published'}</b>{current && `, since ${dt(current.effectiveAt)}`}</p>
        </div>
        <span className={`h-10 w-10 rounded-full ${gold ? 'bg-gradient-to-br from-brand-yellow to-brand-gold' : 'bg-gradient-to-br from-slate-100 to-slate-400'}`} />
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="New rate (₹ per gram)" className="sm:col-span-2"><input className="input text-lg font-bold" type="number" step="0.01" min="0" required value={f.ratePerGram} onChange={(e) => { setF((s) => ({ ...s, ratePerGram: e.target.value })); setConfirm(false); }} /></Field>
        <Field label="Effective date"><input className="input" type="date" required value={f.effectiveDate} onChange={(e) => setF((s) => ({ ...s, effectiveDate: e.target.value }))} /></Field>
        <Field label="Effective time (IST)"><input className="input" type="time" required value={f.effectiveTime} onChange={(e) => setF((s) => ({ ...s, effectiveTime: e.target.value }))} /></Field>
        <Field label="Rate status"><select className="input" value={f.status} onChange={(e) => setF((s) => ({ ...s, status: e.target.value }))}><option value="PUBLISHED">Publish</option><option value="DRAFT">Save as draft</option></select></Field>
        <Field label="Notes"><input className="input" value={f.notes} onChange={(e) => setF((s) => ({ ...s, notes: e.target.value }))} placeholder="Optional" /></Field>
      </div>
      {err && <div className="mt-3"><ErrorBox>{err}</ErrorBox></div>}
      <button className={`mt-4 w-full ${confirm ? 'btn bg-amber-500 text-white' : 'btn-primary'}`} disabled={busy}>{busy && <Spinner />}{confirm ? 'Yes, the rate is correct – save' : f.status === 'PUBLISHED' ? 'Publish rate' : 'Save draft'}</button>
    </form>
  );
}

export default function Rates() {
  const [sp] = useSearchParams();
  const toast = useToast();
  const [metal, setMetal] = useState(sp.get('metal') ?? '');
  const [page, setPage] = useState(1);
  const [d, setD] = useState<R | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(() => { api<R>('/admin/settings/rates', { query: { metal, page, pageSize: 15 } }).then(setD).catch((e) => setErr(e.message)); }, [metal, page]);
  useEffect(load, [load]);
  const setStatus = async (r: Rate, status: 'PUBLISHED' | 'UNPUBLISHED') => {
    try { await api(`/admin/settings/rates/${r.id}/status`, { method: 'PATCH', body: { status } }); toast('ok', status === 'PUBLISHED' ? 'Rate published' : 'Rate unpublished'); load(); }
    catch (x) { toast('err', (x as ApiError).message); }
  };
  return (
    <>
      <PageHeader title="Gold & Silver Rates" subtitle="Admin-entered rates are the only source used by the website. The latest published rate with an effective time in the past is shown to customers." />
      {err && <ErrorBox>{err}</ErrorBox>}
      {!d ? <Loading /> : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <RateForm metal="GOLD_22K" current={d.current.GOLD_22K} onSaved={load} />
            <RateForm metal="SILVER" current={d.current.SILVER} onSaved={load} />
          </div>
          <div className="card mt-6 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <h2 className="font-bold">Rate history</h2>
              <select className="input w-48" value={metal} onChange={(e) => { setMetal(e.target.value); setPage(1); }} aria-label="Metal"><option value="">Gold & silver</option><option value="GOLD_22K">Gold 22K</option><option value="SILVER">Silver</option></select>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50"><tr><th className="th">Metal</th><th className="th text-right">Rate / g</th><th className="th">Effective</th><th className="th">Status</th><th className="th">Entered by</th><th className="th">Notes</th><th className="th"></th></tr></thead>
                <tbody>{d.items.map((r) => {
                  const live = d.current[r.metal]?.id === r.id;
                  return (
                    <tr key={r.id} className={`border-t border-slate-100 ${live ? 'bg-emerald-50/50' : ''}`}>
                      <td className="td font-semibold">{r.metal === 'GOLD_22K' ? 'Gold 22K' : 'Silver'}</td>
                      <td className="td text-right font-bold">{inr2(r.ratePerGram)}</td>
                      <td className="td">{dt(r.effectiveAt)}</td>
                      <td className="td"><Badge value={r.status} label={live ? 'Live now' : r.status.toLowerCase().replace(/^\w/, (c) => c.toUpperCase())} /></td>
                      <td className="td text-slate-500">{r.createdBy ?? '—'}</td>
                      <td className="td max-w-[200px] truncate text-slate-500">{r.notes}</td>
                      <td className="td text-right">{r.status === 'PUBLISHED' ? <button className="btn-secondary btn-sm" onClick={() => setStatus(r, 'UNPUBLISHED')}>Unpublish</button> : <button className="btn-secondary btn-sm" onClick={() => setStatus(r, 'PUBLISHED')}>Publish</button>}</td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </div>
            <Pager page={d.page} pageSize={d.pageSize} total={d.total} onPage={setPage} />
          </div>
        </>
      )}
    </>
  );
}
