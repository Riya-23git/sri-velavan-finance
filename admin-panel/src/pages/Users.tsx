import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { dt, mobileDigits } from '../lib/format';
import { ErrorBox, Field, Loading, Modal, PageHeader, Spinner, Toggle } from '../components/ui';
import { useToast } from '../context/Toast';

type U = { id: string; name: string; username: string; mobile: string | null; role: 'SUPER_ADMIN' | 'ADMIN' | 'STAFF'; isActive: boolean; lastLoginAt: string | null };
const ROLES = { SUPER_ADMIN: 'Super Admin – everything incl. users', ADMIN: 'Admin – approve enquiries, rates, settings, branches, content', STAFF: 'Staff – view & review enquiries, notes (cannot approve)' };

export default function Users() {
  const toast = useToast();
  const [list, setList] = useState<U[] | null>(null);
  const [edit, setEdit] = useState<(Partial<U> & { password?: string }) | null>(null);
  const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const load = useCallback(() => { api<{ users: U[] }>('/admin/users').then((r) => setList(r.users)).catch((e) => setErr(e.message)); }, []);
  useEffect(load, [load]);
  const save = async () => {
    if (!edit) return; setBusy(true); setErr(null);
    const body = { name: edit.name, username: edit.username, mobile: edit.mobile ?? '', role: edit.role, isActive: edit.isActive, password: edit.password ?? '' };
    try { await api(edit.id ? `/admin/users/${edit.id}` : '/admin/users', { method: edit.id ? 'PUT' : 'POST', body }); toast('ok', 'User saved'); setEdit(null); load(); }
    catch (x) { setErr((x as ApiError).message); } finally { setBusy(false); }
  };
  return (
    <>
      <PageHeader title="Admin Users" subtitle="Control who can sign in to the admin panel and what they can do." actions={<button className="btn-primary" onClick={() => setEdit({ role: 'STAFF', isActive: true, name: '', username: '', mobile: '' })}><Plus className="h-4 w-4" />Add user</button>} />
      {!list ? <Loading /> : (
        <div className="card overflow-hidden"><table className="w-full text-sm">
          <thead className="bg-slate-50"><tr><th className="th">Name</th><th className="th">Username</th><th className="th">Mobile</th><th className="th">Role</th><th className="th">Last login</th><th className="th">Status</th><th className="th"></th></tr></thead>
          <tbody>{list.map((u) => (
            <tr key={u.id} className="border-t border-slate-100"><td className="td font-semibold">{u.name}</td><td className="td">{u.username}</td><td className="td">{u.mobile ?? '—'}</td>
              <td className="td">{u.role.replace('_', ' ')}</td><td className="td">{dt(u.lastLoginAt)}</td><td className="td">{u.isActive ? 'Active' : <span className="text-red-600">Disabled</span>}</td>
              <td className="td text-right"><button className="btn-secondary btn-sm" onClick={() => setEdit(u)}><Pencil className="h-3.5 w-3.5" />Edit</button></td></tr>
          ))}</tbody></table></div>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit admin user' : 'Add admin user'}>
        {edit && <div className="space-y-3">
          {err && <ErrorBox>{err}</ErrorBox>}
          <Field label="Full name"><input className="input" value={edit.name ?? ''} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Username"><input className="input" value={edit.username ?? ''} onChange={(e) => setEdit({ ...edit, username: e.target.value })} /></Field>
            <Field label="Mobile (optional)"><input className="input" value={edit.mobile ?? ''} inputMode="numeric" placeholder="10-digit number" onChange={(e) => setEdit({ ...edit, mobile: mobileDigits(e.target.value) })} /></Field>
          </div>
          <Field label="Role"><select className="input" value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value as U['role'] })}>{Object.entries(ROLES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
          <Field label={edit.id ? 'Reset password (leave blank to keep)' : 'Password'} hint="Minimum 8 characters with a letter and a number"><input className="input" type="password" autoComplete="new-password" value={edit.password ?? ''} onChange={(e) => setEdit({ ...edit, password: e.target.value })} /></Field>
          <Toggle checked={!!edit.isActive} onChange={(v) => setEdit({ ...edit, isActive: v })} label="Can sign in" />
          <div className="flex justify-end gap-2"><button className="btn-secondary" onClick={() => setEdit(null)}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy}>{busy && <Spinner />}Save user</button></div>
        </div>}
      </Modal>
    </>
  );
}
