import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '../lib/api';
import { dt } from '../lib/format';
import { ErrorBox, Field, Loading, PageHeader, Spinner, Toggle } from '../components/ui';
import { ListEditor, StringListEditor } from '../components/ListEditor';
import { ImageInput } from '../components/ImageInput';
import { useToast } from '../context/Toast';

type Cat = {
  id: string; category: string; displayName: string; tagline: string | null; description: string | null; enabled: boolean; interestRate: number;
  /** Rate for old vehicles; null when the category has a single rate */
  usedInterestRate: number | null;
  calculationMethod: 'FLAT' | 'REDUCING'; minLoanAmount: number; maxLoanAmount: number; minTenureMonths: number; maxTenureMonths: number; maxFinancePercent: number;
  processingFeeType: 'PERCENT' | 'FIXED'; processingFeeValue: number; otherFees: { label: string; amount: number }[]; features: string[]; imageUrl: string | null; updatedAt: string;
};

function CatForm({ initial, onSaved }: { initial: Cat; onSaved: (c: Cat) => void }) {
  const toast = useToast();
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => setF(initial), [initial]);
  const set = <K extends keyof Cat>(k: K, v: Cat[K]) => setF((s) => ({ ...s, [k]: v }));
  const n = (k: keyof Cat) => (e: { target: { value: string } }) => set(k, (e.target.value === '' ? '' : Number(e.target.value)) as never);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null); setErrs({});
    const { id: _i, category, updatedAt: _u, ...body } = f;
    try { const r = await api<{ category: Cat }>(`/admin/settings/auto/${category}`, { method: 'PUT', body }); onSaved(r.category); toast('ok', `${f.displayName} saved`); }
    catch (x) { const ae = x as ApiError; setErr(ae.message); setErrs(Object.fromEntries((ae.fields ?? []).map((q) => [q.field, q.message]))); }
    finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="card space-y-6 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Toggle checked={f.enabled} onChange={(v) => set('enabled', v)} label={f.enabled ? 'Shown on website' : 'Hidden from website'} />
        <span className="text-xs text-slate-400">Last saved {dt(f.updatedAt)}</span>
      </div>
      <fieldset className={`grid gap-4 ${initial.usedInterestRate !== null ? 'md:grid-cols-2 xl:grid-cols-4' : 'md:grid-cols-3'}`}>
        <legend className="mb-2 text-sm font-bold text-slate-800">Interest <span className="font-normal text-slate-500">(not shown to customers)</span></legend>
        <Field label={initial.usedInterestRate !== null ? 'New vehicle interest (% per annum)' : 'Interest rate (% per annum)'} error={errs.interestRate}><input className="input text-lg font-bold" type="number" step="0.001" value={f.interestRate} onChange={n('interestRate')} /></Field>
        {initial.usedInterestRate !== null && (
          <Field label="Old vehicle interest (% per annum)" error={errs.usedInterestRate}><input className="input text-lg font-bold" type="number" step="0.001" min={0} required value={f.usedInterestRate ?? ''} onChange={n('usedInterestRate')} /></Field>
        )}
        <Field label="Interest calculation method" hint={f.calculationMethod === 'FLAT' ? 'Interest on full principal for whole tenure' : 'EMI on reducing principal (standard EMI formula)'}>
          <select className="input" value={f.calculationMethod} onChange={(e) => set('calculationMethod', e.target.value as Cat['calculationMethod'])}><option value="REDUCING">Reducing balance</option><option value="FLAT">Flat interest</option></select>
        </Field>
        <Field label="Max finance (% of vehicle price)" error={errs.maxFinancePercent} hint={`Min down payment = ${(100 - Number(f.maxFinancePercent || 0)).toFixed(0)}%`}><input className="input" type="number" step="0.01" value={f.maxFinancePercent} onChange={n('maxFinancePercent')} /></Field>
      </fieldset>
      <fieldset className="grid gap-4 md:grid-cols-4">
        <legend className="mb-2 text-sm font-bold text-slate-800">Limits</legend>
        <Field label="Minimum loan amount (₹)" error={errs.minLoanAmount}><input className="input" type="number" value={f.minLoanAmount} onChange={n('minLoanAmount')} /></Field>
        <Field label="Maximum loan amount (₹)" error={errs.maxLoanAmount}><input className="input" type="number" value={f.maxLoanAmount} onChange={n('maxLoanAmount')} /></Field>
        <Field label="Minimum tenure (months)" error={errs.minTenureMonths}><input className="input" type="number" value={f.minTenureMonths} onChange={n('minTenureMonths')} /></Field>
        <Field label="Maximum tenure (months)" error={errs.maxTenureMonths}><input className="input" type="number" value={f.maxTenureMonths} onChange={n('maxTenureMonths')} /></Field>
      </fieldset>
      <fieldset className="grid gap-4 md:grid-cols-3">
        <legend className="mb-2 text-sm font-bold text-slate-800">Charges</legend>
        <Field label="Processing charge type"><select className="input" value={f.processingFeeType} onChange={(e) => set('processingFeeType', e.target.value as Cat['processingFeeType'])}><option value="PERCENT">% of loan amount</option><option value="FIXED">Fixed amount (₹)</option></select></Field>
        <Field label={f.processingFeeType === 'PERCENT' ? 'Processing charge (%)' : 'Processing charge (₹)'} error={errs.processingFeeValue}><input className="input" type="number" step="0.01" value={f.processingFeeValue} onChange={n('processingFeeValue')} /></Field>
        <div className="md:col-span-3"><span className="label">Other applicable fees</span>
          <ListEditor items={f.otherFees} onChange={(v) => set('otherFees', v)} blank={{ label: '', amount: 0 }} addLabel="Add fee"
            columns={[{ key: 'label', label: 'Fee name' }, { key: 'amount', label: 'Amount (₹)', type: 'number', width: 'w-40' }]} /></div>
      </fieldset>
      <fieldset className="grid gap-4 md:grid-cols-2">
        <legend className="mb-2 text-sm font-bold text-slate-800">Website display</legend>
        <Field label="Display name" error={errs.displayName}><input className="input" value={f.displayName} onChange={(e) => set('displayName', e.target.value)} /></Field>
        <Field label="Tagline"><input className="input" value={f.tagline ?? ''} onChange={(e) => set('tagline', e.target.value)} /></Field>
        <Field label="Description" className="md:col-span-2"><textarea className="input min-h-[70px]" value={f.description ?? ''} onChange={(e) => set('description', e.target.value)} /></Field>
        <div><span className="label">Features (bullet points)</span><StringListEditor items={f.features} onChange={(v) => set('features', v)} addLabel="Add feature" /></div>
        <div><span className="label">Vehicle image (optional – replaces illustration)</span><ImageInput value={f.imageUrl} onChange={(u) => set('imageUrl', u)} endpoint="/admin/settings/image" /></div>
      </fieldset>
      {err && <ErrorBox>{err}</ErrorBox>}
      <div className="flex justify-end"><button className="btn-primary px-6" disabled={busy}>{busy && <Spinner />}Save {f.displayName}</button></div>
    </form>
  );
}

export default function AutoSettings() {
  const [cats, setCats] = useState<Cat[] | null>(null);
  const [tab, setTab] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api<{ categories: Cat[] }>('/admin/settings/auto').then((r) => setCats(r.categories)).catch((e) => setErr(e.message)); }, []);
  if (err) return <ErrorBox>{err}</ErrorBox>;
  if (!cats) return <Loading />;
  return (
    <>
      <PageHeader title="Auto Finance Settings" subtitle="Rates and limits used by the website calculator and backend verification. Changes apply to new calculations only – submitted enquiries keep their original rates." />
      <div className="mb-4 flex gap-1 rounded-lg bg-slate-200/70 p-1">
        {cats.map((c, i) => <button key={c.id} onClick={() => setTab(i)} className={`flex-1 rounded-md px-3 py-2 text-sm font-semibold ${tab === i ? 'bg-white shadow-sm' : 'text-slate-600'}`}>{c.displayName}{!c.enabled && <span className="ml-1 text-xs text-red-600">(off)</span>}</button>)}
      </div>
      <CatForm key={cats[tab].id} initial={cats[tab]} onSaved={(c) => setCats((l) => l!.map((x) => (x.id === c.id ? c : x)))} />
    </>
  );
}
