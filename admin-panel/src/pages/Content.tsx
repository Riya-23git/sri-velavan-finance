import { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Pencil } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { ErrorBox, Field, Loading, Modal, PageHeader, Spinner, Toggle } from '../components/ui';
import { ImageInput } from '../components/ImageInput';
import { useToast } from '../context/Toast';

type V = string | number | boolean | null | V[] | { [k: string]: V };
const SECTIONS: Record<string, { title: string; help: string }> = {
  hero: { title: 'Homepage headline', help: 'Main headline, subtitle, buttons and stats at the top of the home page.' },
  announcement: { title: 'Announcement bar', help: 'Thin message bar above the header on every page.' },
  contact: { title: 'Contact information', help: 'Phone, WhatsApp number (with country code, e.g. 919876543210), email and address.' },
  services: { title: 'Service cards', help: 'Text on the Auto Finance and Gold Loan cards on the home page.' },
  whyChoose: { title: 'Why choose us', help: 'Icons: zap, shield, percent, map-pin, calendar, headset.' },
  howItWorks: { title: 'How it works', help: 'Steps shown on the home page.' },
  about: { title: 'About Us page', help: 'Story, mission, vision, values and stats.' },
  footer: { title: 'Footer', help: 'Tagline, copyright, regulatory note and social links.' },
  policies: { title: 'Policies & disclaimer', help: 'Privacy policy, terms, and the disclaimer shown under every calculator.' },
};
const LONG = new Set(['subtitle', 'story', 'intro', 'mission', 'vision', 'text', 'privacy', 'terms', 'disclaimer', 'tagline', 'regNote', 'address', 'goldText', 'autoText']);
const human = (k: string) => k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());

function Editor({ value, onChange, name }: { value: V; onChange: (v: V) => void; name: string }) {
  if (typeof value === 'boolean') return <Toggle checked={value} onChange={onChange} label={human(name)} />;
  if (typeof value === 'string' || typeof value === 'number' || value === null) {
    if (name === 'imageUrl') return <Field label="Image"><ImageInput value={value as string} onChange={(u) => onChange(u ?? '')} endpoint="/admin/content/upload" /></Field>;
    return <Field label={human(name)}>{LONG.has(name) ? <textarea className={`input ${['privacy', 'terms', 'story'].includes(name) ? 'min-h-[160px]' : 'min-h-[70px]'}`} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} /> : <input className="input" value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} />}</Field>;
  }
  if (Array.isArray(value)) {
    const template = value[0] && typeof value[0] === 'object' ? Object.fromEntries(Object.keys(value[0] as object).map((k) => [k, ''])) : '';
    return (
      <div><span className="label">{human(name)}</span>
        <div className="space-y-2">
          {value.map((item, i) => (
            <div key={i} className="flex gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="grid flex-1 gap-2 sm:grid-cols-2">
                {item && typeof item === 'object' && !Array.isArray(item)
                  ? Object.entries(item).map(([k, v]) => <div key={k} className={LONG.has(k) ? 'sm:col-span-2' : ''}><Editor name={k} value={v} onChange={(nv) => onChange(value.map((x, j) => (j === i ? { ...(x as object), [k]: nv } : x)) as V)} /></div>)
                  : <Editor name="item" value={item} onChange={(nv) => onChange(value.map((x, j) => (j === i ? nv : x)))} />}
              </div>
              <button type="button" className="btn-danger btn-sm self-start" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
          <button type="button" className="btn-secondary btn-sm" onClick={() => onChange([...value, template as V])}><Plus className="h-4 w-4" />Add</button>
        </div>
      </div>
    );
  }
  return (
    <fieldset className="grid gap-3 sm:grid-cols-2">
      {Object.entries(value).map(([k, v]) => <div key={k} className={Array.isArray(v) || LONG.has(k) || (v && typeof v === 'object') ? 'sm:col-span-2' : ''}><Editor name={k} value={v} onChange={(nv) => onChange({ ...(value as object), [k]: nv } as V)} /></div>)}
    </fieldset>
  );
}

function Section({ k, initial }: { k: string; initial: V }) {
  const toast = useToast();
  const [v, setV] = useState(initial); const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  const save = async () => {
    setBusy(true); setErr(null);
    try { await api(`/admin/content/${k}`, { method: 'PUT', body: v }); toast('ok', `${SECTIONS[k]?.title ?? k} saved – live on website`); }
    catch (x) { setErr((x as ApiError).message); } finally { setBusy(false); }
  };
  return (
    <div className="card p-5">
      <p className="mb-4 text-sm text-slate-500">{SECTIONS[k]?.help}</p>
      <Editor name={k} value={v} onChange={setV} />
      {err && <div className="mt-3"><ErrorBox>{err}</ErrorBox></div>}
      <div className="mt-5 flex justify-end"><button className="btn-primary px-6" onClick={save} disabled={busy}>{busy && <Spinner />}Save {SECTIONS[k]?.title ?? k}</button></div>
    </div>
  );
}

type Banner = { id: string; title: string; subtitle: string | null; imageUrl: string | null; ctaLabel: string | null; ctaLink: string | null; placement: string; isActive: boolean; sortOrder: number };
function Banners() {
  const toast = useToast();
  const [list, setList] = useState<Banner[] | null>(null);
  const [edit, setEdit] = useState<Partial<Banner> | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const load = useCallback(() => {
    setLoadErr(null);
    api<{ banners: Banner[] }>('/admin/content/banners').then((r) => setList(r.banners)).catch((e) => setLoadErr((e as ApiError).message));
  }, []);
  useEffect(load, [load]);
  const save = async () => {
    if (!edit) return; setErr(null);
    const { id, ...body } = edit as Banner & { createdAt?: string; updatedAt?: string };
    delete (body as Record<string, unknown>).createdAt; delete (body as Record<string, unknown>).updatedAt;
    try { await api(id ? `/admin/content/banners/${id}` : '/admin/content/banners', { method: id ? 'PUT' : 'POST', body }); toast('ok', 'Banner saved'); setEdit(null); load(); }
    catch (x) { setErr((x as ApiError).message); }
  };
  const del = async (b: Banner) => {
    if (!confirm(`Delete banner "${b.title}"?`)) return;
    try { await api(`/admin/content/banners/${b.id}`, { method: 'DELETE' }); toast('ok', 'Banner deleted'); load(); }
    catch (x) { toast('err', (x as ApiError).message); }
  };
  const set = (k: keyof Banner, v: unknown) => setEdit((e) => ({ ...e, [k]: v }));
  return (
    <div className="card p-5">
      <div className="mb-4 flex items-center justify-between"><p className="text-sm text-slate-500">Promotional banners shown on the home page.</p>
        <button className="btn-primary btn-sm" onClick={() => setEdit({ title: '', subtitle: '', ctaLabel: '', ctaLink: '', placement: 'HOME_PROMO', isActive: true, sortOrder: 0, imageUrl: null })}><Plus className="h-4 w-4" />Add banner</button></div>
      {loadErr ? <ErrorBox>{loadErr}</ErrorBox> : !list ? <Loading /> : (
        <div className="grid gap-3 md:grid-cols-2">{list.map((b) => (
          <div key={b.id} className={`flex gap-3 rounded-lg border p-3 ${b.isActive ? 'border-slate-200' : 'border-dashed border-slate-300 opacity-60'}`}>
            {b.imageUrl ? <img src={b.imageUrl} alt="" className="h-16 w-24 rounded object-cover" /> : <div className="h-16 w-24 rounded bg-gradient-to-br from-brand-red to-brand-yellow" />}
            <div className="min-w-0 flex-1"><p className="font-semibold">{b.title}</p><p className="truncate text-xs text-slate-500">{b.subtitle}</p><p className="text-xs text-slate-400">{b.isActive ? 'Active' : 'Hidden'}, order {b.sortOrder}</p></div>
            <div className="flex flex-col gap-1"><button className="btn-secondary btn-sm" onClick={() => setEdit(b)}><Pencil className="h-3.5 w-3.5" /></button><button className="btn-danger btn-sm" onClick={() => del(b)}><Trash2 className="h-3.5 w-3.5" /></button></div>
          </div>
        ))}</div>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit banner' : 'Add banner'}>
        {edit && <div className="space-y-3">
          {err && <ErrorBox>{err}</ErrorBox>}
          <Field label="Title"><input className="input" value={edit.title ?? ''} onChange={(e) => set('title', e.target.value)} /></Field>
          <Field label="Subtitle"><textarea className="input" value={edit.subtitle ?? ''} onChange={(e) => set('subtitle', e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Button label"><input className="input" value={edit.ctaLabel ?? ''} onChange={(e) => set('ctaLabel', e.target.value)} /></Field>
            <Field label="Button link" hint="e.g. /gold-loan#calculator"><input className="input" value={edit.ctaLink ?? ''} onChange={(e) => set('ctaLink', e.target.value)} /></Field>
            <Field label="Display order"><input className="input" type="number" value={edit.sortOrder ?? 0} onChange={(e) => set('sortOrder', Number(e.target.value))} /></Field>
            <div className="flex items-end pb-2"><Toggle checked={!!edit.isActive} onChange={(v) => set('isActive', v)} label="Active" /></div>
          </div>
          <Field label="Background image (optional)"><ImageInput value={edit.imageUrl} onChange={(u) => set('imageUrl', u)} endpoint="/admin/content/banners/upload" /></Field>
          <div className="flex justify-end gap-2"><button className="btn-secondary" onClick={() => setEdit(null)}>Cancel</button><button className="btn-primary" onClick={save}>Save banner</button></div>
        </div>}
      </Modal>
    </div>
  );
}

export default function Content() {
  const [data, setData] = useState<{ content: Record<string, V>; keys: string[] } | null>(null);
  const [tab, setTab] = useState('hero');
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api<{ content: Record<string, V>; keys: string[] }>('/admin/content').then(setData).catch((e) => setErr(e.message)); }, []);
  if (err) return <ErrorBox>{err}</ErrorBox>;
  if (!data) return <Loading />;
  const tabs = [...Object.keys(SECTIONS).filter((k) => data.keys.includes(k)), 'banners'];
  return (
    <>
      <PageHeader title="Website Content" subtitle="Update text, contact details and promotions. Changes go live immediately – no code changes needed." />
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav className="flex gap-1 overflow-x-auto lg:flex-col">
          {tabs.map((k) => <button key={k} onClick={() => setTab(k)} className={`whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-semibold ${tab === k ? 'bg-brand-red text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{k === 'banners' ? 'Promotional banners' : SECTIONS[k].title}</button>)}
        </nav>
        <div>{tab === 'banners' ? <Banners /> : <Section key={tab} k={tab} initial={data.content[tab]} />}</div>
      </div>
    </>
  );
}
