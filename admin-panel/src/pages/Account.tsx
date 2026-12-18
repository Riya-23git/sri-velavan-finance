import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../context/Auth';
import { useToast } from '../context/Toast';
import { ErrorBox, Field, PageHeader, Spinner } from '../components/ui';

export default function Account() {
  const { admin } = useAuth(); const toast = useToast();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(null);
    if (f.newPassword !== f.confirm) { setErr('New passwords do not match'); return; }
    setBusy(true);
    try { await api('/admin/auth/change-password', { body: { currentPassword: f.currentPassword, newPassword: f.newPassword } }); toast('ok', 'Password changed. Other sessions were signed out.'); setF({ currentPassword: '', newPassword: '', confirm: '' }); }
    catch (x) { setErr((x as ApiError).message); } finally { setBusy(false); }
  };
  return (
    <>
      <PageHeader title="My account" subtitle={`${admin?.name} (${admin?.username}), ${admin?.role.replace('_', ' ').toLowerCase()}`} />
      <form onSubmit={submit} className="card max-w-md space-y-4 p-5">
        <h2 className="font-bold">Change password</h2>
        {err && <ErrorBox>{err}</ErrorBox>}
        <Field label="Current password"><input className="input" type="password" autoComplete="current-password" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} required /></Field>
        <Field label="New password" hint="At least 8 characters with a letter and a number"><input className="input" type="password" autoComplete="new-password" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} required /></Field>
        <Field label="Confirm new password"><input className="input" type="password" autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} required /></Field>
        <button className="btn-primary" disabled={busy}>{busy && <Spinner />}Change password</button>
      </form>
    </>
  );
}
