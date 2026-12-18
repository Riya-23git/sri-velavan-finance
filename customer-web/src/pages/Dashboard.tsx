import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { LogOut, UserRound, Phone, Building2, FileText, Save } from 'lucide-react';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { CustomerEnquiry } from '../lib/types';
import { Alert, PageLoader, Spinner } from '../components/ui';
import { EnquiryCard } from '../components/EnquiryCard';
import { useBranches } from '../components/calculators/EnquiryForm';

export default function Dashboard() {
  const { customer, loading, logout, setCustomer } = useAuth();
  const branches = useBranches();
  const [list, setList] = useState<CustomerEnquiry[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [tab, setTab] = useState<'ALL' | 'AUTO' | 'GOLD'>('ALL');
  const [profile, setProfile] = useState({ name: '', preferredBranchId: '' });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!customer) return;
    setProfile({ name: customer.name ?? '', preferredBranchId: customer.preferredBranchId ?? '' });
    api<{ enquiries: CustomerEnquiry[] }>('/customer/enquiries').then((d) => setList(d.enquiries)).catch((e) => setErr(e.message));
  }, [customer]);

  if (loading) return <PageLoader />;
  if (!customer) return <Navigate to="/login" state={{ from: '/dashboard' }} replace />;

  const saveProfile = async () => {
    setSaving(true); setSaved(false); setErr(null);
    try {
      const r = await api<{ customer: typeof customer }>('/customer/me', { method: 'PATCH', body: { name: profile.name || undefined, preferredBranchId: profile.preferredBranchId || null } });
      setCustomer(r.customer); setSaved(true);
    } catch (e) { setErr((e as ApiError).message); } finally { setSaving(false); }
  };

  const shown = (list ?? []).filter((e) => tab === 'ALL' || e.type === tab);
  const count = (t: string) => (list ?? []).filter((e) => e.type === t).length;
  const prefBranch = branches.find((b) => b.id === customer.preferredBranchId);

  return (
    <section className="bg-brand-ink/[0.02] py-10 sm:py-14">
      <div className="container-x">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-brand-ink/55">Welcome back</p>
            <h1 className="text-3xl font-extrabold sm:text-4xl">{customer.name || 'Customer'}</h1>
          </div>
          <div className="flex gap-2">
            <Link to="/calculator" className="btn-red">New enquiry</Link>
            <button onClick={logout} className="btn border border-brand-ink/15 hover:bg-white"><LogOut className="h-4 w-4" />Sign out</button>
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[320px_1fr]">
          <aside className="space-y-4">
            <div className="card p-6">
              <h2 className="flex items-center gap-2 font-bold"><UserRound className="h-5 w-5 text-brand-red" />My profile</h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-brand-ink/40" /><dd className="font-semibold">+91 {customer.mobile}</dd><span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">Verified</span></div>
                {prefBranch && <div className="flex items-center gap-2"><Building2 className="h-4 w-4 text-brand-ink/40" /><dd>{prefBranch.name}</dd></div>}
              </dl>
              <div className="mt-5 space-y-3">
                <div><label className="field-label" htmlFor="pname">Name</label><input id="pname" className="field" value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} /></div>
                <div><label className="field-label" htmlFor="pbranch">Preferred branch</label>
                  <select id="pbranch" className="field" value={profile.preferredBranchId} onChange={(e) => setProfile((p) => ({ ...p, preferredBranchId: e.target.value }))}>
                    <option value="">Not selected</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select></div>
                <button onClick={saveProfile} disabled={saving} className="btn-outline w-full py-2.5">{saving ? <Spinner /> : <Save className="h-4 w-4" />}{saved ? 'Saved' : 'Save profile'}</button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[['Total', list?.length ?? 0], ['Auto', count('AUTO')], ['Gold', count('GOLD')]].map(([l, v]) => (
                <div key={l as string} className="card p-4"><p className="font-display text-2xl font-extrabold text-brand-red">{v}</p><p className="text-xs font-semibold text-brand-ink/55">{l}</p></div>
              ))}
            </div>
          </aside>

          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-xl font-bold"><FileText className="h-5 w-5 text-brand-red" />My enquiries & calculation history</h2>
              <div className="inline-flex rounded-full bg-brand-ink/5 p-1" role="tablist">
                {(['ALL', 'AUTO', 'GOLD'] as const).map((t) => (
                  <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-full px-4 py-1.5 text-sm font-bold ${tab === t ? 'bg-white shadow-card' : 'text-brand-ink/60'}`}>
                    {t === 'ALL' ? 'All' : t === 'AUTO' ? 'Auto finance' : 'Gold loan'}
                  </button>
                ))}
              </div>
            </div>
            {err && <Alert>{err}</Alert>}
            {!list && !err && <PageLoader />}
            {list && !shown.length && (
              <div className="card p-10 text-center">
                <p className="font-bold">No enquiries yet</p>
                <p className="mt-1 text-sm text-brand-ink/60">Use a calculator and submit an enquiry. It will appear here with live status updates.</p>
                <div className="mt-5 flex justify-center gap-2"><Link to="/auto-finance#calculator" className="btn-red">Auto loan EMI</Link><Link to="/gold-loan#calculator" className="btn-yellow">Gold loan</Link></div>
              </div>
            )}
            <div className="space-y-3">{shown.map((e) => <EnquiryCard key={e.id} e={e} />)}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
