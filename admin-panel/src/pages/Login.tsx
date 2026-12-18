import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { useAuth, type Admin } from '../context/Auth';
import { ErrorBox, Field, Spinner } from '../components/ui';

export default function Login() {
  const { admin, setAdmin } = useAuth();
  const nav = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from || '/';
  const [identifier, setId] = useState('');
  const [password, setPw] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (admin) return <Navigate to={from} replace />;
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(null); setBusy(true);
    try { const r = await api<{ admin: Admin }>('/admin/auth/login', { body: { identifier, password } }); setAdmin(r.admin); nav(from, { replace: true }); }
    catch (e) { setErr((e as ApiError).message); } finally { setBusy(false); }
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-red to-[#7A0D12] p-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-2xl">
        <img src={`${import.meta.env.BASE_URL}logo.jpg`} alt="Sri Velavan Finance" className="h-20 w-20 rounded-xl object-cover" />
        <h1 className="mt-4 text-2xl font-extrabold">Admin sign in</h1>
        <p className="mt-1 text-sm text-slate-500">Sri Velavan Finance management panel</p>
        <div className="mt-6 space-y-4">
          {err && <ErrorBox>{err}</ErrorBox>}
          <Field label="Username or mobile number"><input className="input py-2.5" value={identifier} onChange={(e) => setId(e.target.value)} autoComplete="username" required autoFocus /></Field>
          <Field label="Password"><input type="password" className="input py-2.5" value={password} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" required /></Field>
          <button className="btn-primary w-full py-2.5" disabled={busy}>{busy ? <Spinner /> : <LogIn className="h-4 w-4" />}Sign in</button>
        </div>
        <p className="mt-6 text-center text-xs text-slate-400">Authorised staff only. All actions are logged.</p>
      </form>
    </div>
  );
}
