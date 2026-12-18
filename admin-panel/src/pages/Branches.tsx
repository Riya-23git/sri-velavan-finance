import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Pencil, Trash2, ImagePlus, X, MapPin } from 'lucide-react';
import { api, upload, ApiError } from '../lib/api';
import { Badge, ErrorBox, Field, Loading, Modal, PageHeader, Spinner, Toggle } from '../components/ui';
import { useAuth } from '../context/Auth';
import { useToast } from '../context/Toast';

type Branch = { id: string; name: string; slug: string; address: string; district: string; state: string; pincode: string; phone: string; email: string | null; mapUrl: string | null; latitude: number | null; longitude: number | null; workingHours: string | null; isPublished: boolean; isActive: boolean; sortOrder: number; photos: { id: string; url: string }[]; enquiryCount?: number };
const blank = { name: '', address: '', district: '', state: 'Tamil Nadu', pincode: '', phone: '', email: '', mapUrl: '', latitude: '', longitude: '', workingHours: 'Mon – Sat: 9:30 AM – 6:30 PM', isPublished: true, sortOrder: 0 };

function BranchForm({ branch, onDone }: { branch: Branch | null; onDone: () => void }) {
  const toast = useToast();
  const [f, setF] = useState(() => branch ? { ...blank, ...branch, email: branch.email ?? '', mapUrl: branch.mapUrl ?? '', latitude: branch.latitude?.toString() ?? '', longitude: branch.longitude?.toString() ?? '', workingHours: branch.workingHours ?? '' } : blank);
  const [photos, setPhotos] = useState(branch?.photos ?? []);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: { target: { value: string } }) => setF((s) => ({ ...s, [k]: e.target.value }));
  const fromMapUrl = () => {
    const m = /@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(f.mapUrl) || /query=(-?\d+\.\d+),(-?\d+\.\d+)/.exec(f.mapUrl) || /[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/.exec(f.mapUrl);
    if (m) setF((s) => ({ ...s, latitude: m[1], longitude: m[2] })); else toast('err', 'Could not find coordinates in this link. Enter latitude and longitude manually.');
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(null); setErrs({});
    const body = { ...f, latitude: f.latitude === '' ? null : Number(f.latitude), longitude: f.longitude === '' ? null : Number(f.longitude), sortOrder: Number(f.sortOrder) || 0 };
    for (const k of ['id', 'slug', 'photos', 'isActive', 'createdAt', 'updatedAt', 'enquiryCount']) delete (body as Record<string, unknown>)[k];
    try {
      await api(branch ? `/admin/branches/${branch.id}` : '/admin/branches', { method: branch ? 'PUT' : 'POST', body });
      toast('ok', branch ? 'Branch updated' : 'Branch added'); onDone();
    } catch (x) { const ae = x as ApiError; setErr(ae.message); setErrs(Object.fromEntries((ae.fields ?? []).map((q) => [q.field, q.message]))); }
    finally { setBusy(false); }
  };
  const addPhoto = async (file?: File) => {
    if (!file || !branch) return;
    try { const r = await upload<{ photo: { id: string; url: string } }>(`/admin/branches/${branch.id}/photos`, file); setPhotos((p) => [...p, r.photo]); toast('ok', 'Photo uploaded'); }
    catch (x) { toast('err', (x as ApiError).message); }
  };
  const delPhoto = async (id: string) => {
    try { await api(`/admin/branches/${branch!.id}/photos/${id}`, { method: 'DELETE' }); setPhotos((p) => p.filter((x) => x.id !== id)); }
    catch (x) { toast('err', (x as ApiError).message); }
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      {err && <ErrorBox>{err}</ErrorBox>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Branch name" error={errs.name} className="sm:col-span-2"><input className="input" value={f.name} onChange={set('name')} required /></Field>
        <Field label="Address" error={errs.address} className="sm:col-span-2"><textarea className="input" value={f.address} onChange={set('address')} required /></Field>
        <Field label="District" error={errs.district}><input className="input" value={f.district} onChange={set('district')} required /></Field>
        <Field label="State" error={errs.state}><input className="input" value={f.state} onChange={set('state')} required /></Field>
        <Field label="Pincode" error={errs.pincode}><input className="input" value={f.pincode} onChange={set('pincode')} inputMode="numeric" maxLength={6} required /></Field>
        <Field label="Contact number" error={errs.phone}><input className="input" value={f.phone} onChange={set('phone')} required /></Field>
        <Field label="Email" error={errs.email}><input className="input" type="email" value={f.email} onChange={set('email')} /></Field>
        <Field label="Working hours" error={errs.workingHours}><input className="input" value={f.workingHours} onChange={set('workingHours')} /></Field>
        <Field label="Google Maps link" error={errs.mapUrl} className="sm:col-span-2" hint="Paste the share link from Google Maps">
          <div className="flex gap-2"><input className="input" value={f.mapUrl} onChange={set('mapUrl')} placeholder="https://maps.app.goo.gl/… or https://www.google.com/maps/…" />
            <button type="button" className="btn-secondary whitespace-nowrap" onClick={fromMapUrl}><MapPin className="h-4 w-4" />Read coordinates</button></div>
        </Field>
        <Field label="Latitude" error={errs.latitude}><input className="input" value={f.latitude} onChange={set('latitude')} placeholder="10.7869" /></Field>
        <Field label="Longitude" error={errs.longitude}><input className="input" value={f.longitude} onChange={set('longitude')} placeholder="79.1378" /></Field>
        <Field label="Display order"><input className="input" type="number" value={f.sortOrder} onChange={set('sortOrder')} /></Field>
        <div className="flex items-end pb-2"><Toggle checked={!!f.isPublished} onChange={(v) => setF((s) => ({ ...s, isPublished: v }))} label="Published on website" /></div>
      </div>
      <div>
        <span className="label">Branch photos</span>
        {!branch ? <p className="text-xs text-slate-400">Save the branch first, then upload photos.</p> : (
          <div className="flex flex-wrap gap-2">
            {photos.map((p) => <div key={p.id} className="relative"><img src={p.url} alt="" className="h-20 w-28 rounded-lg object-cover" /><button type="button" onClick={() => delPhoto(p.id)} className="absolute -right-2 -top-2 rounded-full bg-white p-0.5 shadow" aria-label="Delete photo"><X className="h-3.5 w-3.5" /></button></div>)}
            <label className="flex h-20 w-28 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 text-xs text-slate-500 hover:bg-slate-50"><ImagePlus className="h-5 w-5" />Add photo
              <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { addPhoto(e.target.files?.[0]); e.target.value = ''; }} /></label>
          </div>
        )}
      </div>
      <div className="flex justify-end gap-2"><button type="button" className="btn-secondary" onClick={onDone}>Cancel</button><button className="btn-primary" disabled={busy}>{busy && <Spinner />}{branch ? 'Save changes' : 'Add branch'}</button></div>
    </form>
  );
}

export default function Branches() {
  const { can } = useAuth();
  const toast = useToast();
  const [sp, setSp] = useSearchParams();
  const [list, setList] = useState<Branch[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [edit, setEdit] = useState<Branch | null | 'new'>(sp.get('new') ? 'new' : null);
  const load = useCallback(() => { api<{ branches: Branch[] }>('/admin/branches').then((r) => setList(r.branches)).catch((e) => setErr(e.message)); }, []);
  useEffect(load, [load]);
  const status = async (b: Branch, body: Record<string, boolean>) => {
    try { await api(`/admin/branches/${b.id}/status`, { method: 'PATCH', body }); load(); } catch (x) { toast('err', (x as ApiError).message); }
  };
  const remove = async (b: Branch) => {
    if (!confirm(`Delete "${b.name}"? Branches with enquiry history will be deactivated instead.`)) return;
    try { const r = await api<{ message?: string }>(`/admin/branches/${b.id}`, { method: 'DELETE' }); toast('ok', r.message ?? 'Branch deleted'); load(); } catch (x) { toast('err', (x as ApiError).message); }
  };
  const close = () => { setEdit(null); if (sp.get('new')) setSp({}); load(); };
  return (
    <>
      <PageHeader title="Branches" subtitle="Only published and active branches appear on the website." actions={can('branch.manage') && <button className="btn-primary" onClick={() => setEdit('new')}><Plus className="h-4 w-4" />Add branch</button>} />
      {err && <ErrorBox>{err}</ErrorBox>}
      <div className="card overflow-hidden">
        {!list ? <Loading /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50"><tr><th className="th">Branch</th><th className="th">District</th><th className="th">Contact</th><th className="th">Map</th><th className="th">Enquiries</th><th className="th">Website</th><th className="th">Active</th><th className="th"></th></tr></thead>
              <tbody>{list.map((b) => (
                <tr key={b.id} className={`border-t border-slate-100 ${!b.isActive ? 'opacity-60' : ''}`}>
                  <td className="td"><div className="flex items-center gap-3">{b.photos[0] ? <img src={b.photos[0].url} alt="" className="h-10 w-14 rounded object-cover" /> : <div className="h-10 w-14 rounded bg-slate-100" />}<div><p className="font-semibold">{b.name}</p><p className="max-w-xs truncate text-xs text-slate-500">{b.address}, {b.pincode}</p></div></div></td>
                  <td className="td">{b.district}</td><td className="td">{b.phone}</td>
                  <td className="td">{b.latitude != null ? <span className="text-emerald-600">✓ Set</span> : <span className="text-amber-600">Missing</span>}</td>
                  <td className="td">{b.enquiryCount ?? 0}</td>
                  <td className="td">{can('branch.manage') ? <Toggle checked={b.isPublished} onChange={(v) => status(b, { isPublished: v })} label="" /> : <Badge value={b.isPublished ? 'PUBLISHED' : 'UNPUBLISHED'} />}</td>
                  <td className="td">{can('branch.manage') ? <Toggle checked={b.isActive} onChange={(v) => status(b, { isActive: v })} label="" /> : b.isActive ? 'Yes' : 'No'}</td>
                  <td className="td text-right">{can('branch.manage') && <div className="flex justify-end gap-1"><button className="btn-secondary btn-sm" onClick={() => setEdit(b)}><Pencil className="h-3.5 w-3.5" />Edit</button><button className="btn-danger btn-sm" onClick={() => remove(b)} aria-label="Delete"><Trash2 className="h-3.5 w-3.5" /></button></div>}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>
      <Modal open={edit !== null} onClose={close} title={edit === 'new' ? 'Add branch' : 'Edit branch'} wide>
        {edit !== null && <BranchForm branch={edit === 'new' ? null : edit} onDone={close} />}
      </Modal>
    </>
  );
}
