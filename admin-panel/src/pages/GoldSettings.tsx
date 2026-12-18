import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { dt, inr2 } from '../lib/format';
import { ErrorBox, Field, Loading, PageHeader, Spinner, Toggle } from '../components/ui';
import { ListEditor, StringListEditor } from '../components/ListEditor';
import { ImageInput } from '../components/ImageInput';
import { useToast } from '../context/Toast';

type G = {
  id: string; metal: 'GOLD_22K' | 'SILVER'; displayName: string; description: string | null; enabled: boolean; ltvPercent: number;
  purityOptions: { code: string; label: string; percent: number }[]; weightDeductionPercent: number; deductionPerItem: number;
  additionalDeductions: { label: string; type: 'PERCENT' | 'FIXED'; value: number }[]; processingFeeType: 'PERCENT' | 'FIXED'; processingFeeValue: number;
  minLoanAmount: number; maxLoanAmount: number; minWeightGrams: number; maxWeightGrams: number; roundDownTo: number; interestRateMonthly: number | null;
  maxTenureMonths: number | null; features: string[]; valuationNotes: string | null; imageUrl: string | null; updatedAt: string;
};

function GoldForm({ initial, onSaved }: { initial: G; onSaved: (g: G) => void }) {
  const toast = useToast();
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const set = <K extends keyof G>(k: K, v: G[K]) => setF((s) => ({ ...s, [k]: v }));
  const n = (k: keyof G) => (e: { target: { value: string } }) => set(k, (e.target.value === '' ? null : Number(e.target.value)) as never);
  // live example so the owner sees the effect of the rules
  const sample = 10; const purity = f.purityOptions[0]?.percent ?? 100;
  const example = sample * (1 - f.weightDeductionPercent / 100) * (purity / 100) * (f.ltvPercent / 100);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null); setErrs({});
    const { id: _i, metal, updatedAt: _u, ...body } = f;
    try { const r = await api<{ loanType: G }>(`/admin/settings/gold/${metal}`, { method: 'PUT', body }); onSaved(r.loanType); toast('ok', `${f.displayName} saved`); }
    catch (x) { const ae = x as ApiError; setErr(ae.message); setErrs(Object.fromEntries((ae.fields ?? []).map((q) => [q.field.split('.')[0], q.message]))); }
    finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="card space-y-6 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Toggle checked={f.enabled} onChange={(v) => set('enabled', v)} label={f.enabled ? 'Shown on website' : 'Hidden from website'} />
        <span className="text-xs text-slate-400">Daily rate is managed in <Link to="/rates" className="font-semibold text-brand-red">Gold & Silver Rates</Link>. Last saved {dt(f.updatedAt)}</span>
      </div>
      <fieldset className="grid gap-4 md:grid-cols-4">
        <legend className="mb-2 text-sm font-bold">Eligibility & valuation rules</legend>
        <Field label="Loan eligibility (LTV %)" error={errs.ltvPercent} hint="% of assessed value given as loan"><input className="input text-lg font-bold" type="number" step="0.01" value={f.ltvPercent} onChange={n('ltvPercent')} /></Field>
        <Field label="Weight deduction (%)" error={errs.weightDeductionPercent} hint="Wastage / impurity deduction"><input className="input" type="number" step="0.01" value={f.weightDeductionPercent} onChange={n('weightDeductionPercent')} /></Field>
        <Field label="Deduction per item (₹)" error={errs.deductionPerItem}><input className="input" type="number" step="0.01" value={f.deductionPerItem} onChange={n('deductionPerItem')} /></Field>
        <Field label="Round eligible amount down to (₹)" error={errs.roundDownTo}><input className="input" type="number" value={f.roundDownTo} onChange={n('roundDownTo')} /></Field>
        <div className="md:col-span-4 rounded-lg bg-brand-sand px-4 py-3 text-sm">Example: for every 10 g at today's rate, eligible loan ≈ <b>{example.toFixed(2)} g × rate</b> (before per-item and additional deductions).</div>
      </fieldset>
      <div><span className="label">Purity adjustment options (customer selects one)</span>
        {errs.purityOptions && <p className="mb-1 text-xs text-red-600">{errs.purityOptions}</p>}
        <ListEditor items={f.purityOptions} onChange={(v) => set('purityOptions', v)} blank={{ code: '', label: '', percent: 100 }} addLabel="Add purity option"
          columns={[{ key: 'code', label: 'Code', width: 'w-28' }, { key: 'label', label: 'Label shown to customer' }, { key: 'percent', label: '% of rate applied', type: 'number', width: 'w-40' }]} /></div>
      <div><span className="label">Additional deductions</span>
        <ListEditor items={f.additionalDeductions} onChange={(v) => set('additionalDeductions', v)} blank={{ label: '', type: 'FIXED' as const, value: 0 } as G['additionalDeductions'][number]} addLabel="Add deduction"
          columns={[{ key: 'label', label: 'Name' }, { key: 'type', label: 'Type', type: 'select', width: 'w-44', options: [{ value: 'FIXED', label: 'Fixed ₹' }, { value: 'PERCENT', label: '% of eligible' }] }, { key: 'value', label: 'Value', type: 'number', width: 'w-32' }]} /></div>
      <fieldset className="grid gap-4 md:grid-cols-4">
        <legend className="mb-2 text-sm font-bold">Limits & charges</legend>
        <Field label="Minimum loan (₹)" error={errs.minLoanAmount}><input className="input" type="number" value={f.minLoanAmount} onChange={n('minLoanAmount')} /></Field>
        <Field label="Maximum loan (₹)" error={errs.maxLoanAmount}><input className="input" type="number" value={f.maxLoanAmount} onChange={n('maxLoanAmount')} /></Field>
        <Field label="Minimum weight (g)" error={errs.minWeightGrams}><input className="input" type="number" step="0.001" value={f.minWeightGrams} onChange={n('minWeightGrams')} /></Field>
        <Field label="Maximum weight (g)" error={errs.maxWeightGrams}><input className="input" type="number" step="0.001" value={f.maxWeightGrams} onChange={n('maxWeightGrams')} /></Field>
        <Field label="Processing fee type"><select className="input" value={f.processingFeeType} onChange={(e) => set('processingFeeType', e.target.value as G['processingFeeType'])}><option value="PERCENT">% of loan</option><option value="FIXED">Fixed ₹</option></select></Field>
        <Field label="Processing fee value" error={errs.processingFeeValue}><input className="input" type="number" step="0.01" value={f.processingFeeValue} onChange={n('processingFeeValue')} /></Field>
        <Field label="Interest (% per month, display)"><input className="input" type="number" step="0.001" value={f.interestRateMonthly ?? ''} onChange={n('interestRateMonthly')} /></Field>
        <Field label="Max tenure (months, display)"><input className="input" type="number" value={f.maxTenureMonths ?? ''} onChange={n('maxTenureMonths')} /></Field>
      </fieldset>
      <fieldset className="grid gap-4 md:grid-cols-2">
        <legend className="mb-2 text-sm font-bold">Website display</legend>
        <Field label="Display name"><input className="input" value={f.displayName} onChange={(e) => set('displayName', e.target.value)} /></Field>
        <div><span className="label">Image (optional)</span><ImageInput value={f.imageUrl} onChange={(u) => set('imageUrl', u)} endpoint="/admin/settings/image" /></div>
        <Field label="Description"><textarea className="input min-h-[70px]" value={f.description ?? ''} onChange={(e) => set('description', e.target.value)} /></Field>
        <Field label="Valuation note shown under calculator"><textarea className="input min-h-[70px]" value={f.valuationNotes ?? ''} onChange={(e) => set('valuationNotes', e.target.value)} /></Field>
        <div><span className="label">Features</span><StringListEditor items={f.features} onChange={(v) => set('features', v)} addLabel="Add feature" /></div>
      </fieldset>
      {err && <ErrorBox>{err}</ErrorBox>}
      <div className="flex justify-end"><button className="btn-primary px-6" disabled={busy}>{busy && <Spinner />}Save {f.displayName}</button></div>
    </form>
  );
}

export default function GoldSettings() {
  const [list, setList] = useState<G[] | null>(null);
  const [rates, setRates] = useState<Record<string, { ratePerGram: number } | null>>({});
  const [tab, setTab] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    api<{ loanTypes: G[] }>('/admin/settings/gold').then((r) => setList(r.loanTypes)).catch((e) => setErr(e.message));
    api<{ current: Record<string, { ratePerGram: number } | null> }>('/admin/settings/rates', { query: { pageSize: 1 } }).then((r) => setRates(r.current)).catch(() => {});
  }, []);
  if (err) return <ErrorBox>{err}</ErrorBox>;
  if (!list) return <Loading />;
  return (
    <>
      <PageHeader title="Gold Loan Settings" subtitle="Eligibility %, purity adjustments, deductions and valuation rules. The full market value is never used as the loan amount." />
      <div className="mb-4 flex gap-1 rounded-lg bg-slate-200/70 p-1">
        {list.map((g, i) => <button key={g.id} onClick={() => setTab(i)} className={`flex-1 rounded-md px-3 py-2 text-sm font-semibold ${tab === i ? 'bg-white shadow-sm' : 'text-slate-600'}`}>{g.displayName} <span className="text-xs font-normal text-slate-500">{rates[g.metal] ? `(${inr2(rates[g.metal]!.ratePerGram)}/g)` : ''}</span></button>)}
      </div>
      <GoldForm key={list[tab].id} initial={list[tab]} onSaved={(g) => setList((l) => l!.map((x) => (x.id === g.id ? g : x)))} />
    </>
  );
}
