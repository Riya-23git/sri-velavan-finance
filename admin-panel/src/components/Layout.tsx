import { useState } from 'react';
import { NavLink, Outlet, Navigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, FileText, Coins, Car, Gem, Building2, Users, PanelsTopLeft, ShieldCheck, ScrollText, UserCog, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/Auth';
import { Loading } from './ui';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, perm: 'dashboard.view' },
  { to: '/enquiries', label: 'Enquiries', icon: FileText, perm: 'enquiry.view' },
  { to: '/rates', label: 'Gold & Silver Rates', icon: Coins, perm: 'rates.manage' },
  { to: '/auto-settings', label: 'Auto Finance Settings', icon: Car, perm: 'settings.manage' },
  { to: '/gold-settings', label: 'Gold Loan Settings', icon: Gem, perm: 'settings.manage' },
  { to: '/branches', label: 'Branches', icon: Building2, perm: 'branch.view' },
  { to: '/customers', label: 'Customers', icon: Users, perm: 'customer.view' },
  { to: '/content', label: 'Website Content', icon: PanelsTopLeft, perm: 'content.manage' },
  { to: '/users', label: 'Admin Users', icon: ShieldCheck, perm: 'users.manage' },
  { to: '/audit', label: 'Audit Log', icon: ScrollText, perm: 'audit.view' },
];
const ROLE: Record<string, string> = { SUPER_ADMIN: 'Super Admin', ADMIN: 'Admin', STAFF: 'Staff' };

export function Layout() {
  const { admin, loading, can, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  if (loading) return <Loading />;
  if (!admin) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
  const sidebar = (
    <nav className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <img src={`${import.meta.env.BASE_URL}logo.jpg`} alt="" className="h-10 w-10 rounded-lg object-cover" />
        <div className="leading-tight"><p className="font-extrabold text-brand-red">Sri Velavan</p><p className="text-xs font-semibold text-slate-500">Admin panel</p></div>
      </div>
      <div className="flex-1 space-y-0.5 overflow-y-auto px-3">
        {NAV.filter((n) => can(n.perm)).map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === '/'} onClick={() => setOpen(false)}
            className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-brand-red text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}>
            {({ isActive }) => (<><n.icon className={`h-[18px] w-[18px] ${isActive ? 'text-brand-yellow' : ''}`} />{n.label}</>)}
          </NavLink>
        ))}
      </div>
      <div className="border-t border-slate-100 p-3">
        <NavLink to="/account" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-slate-100">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-yellow font-bold">{admin.name[0]}</span>
          <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-sm font-bold">{admin.name}</span><span className="text-xs text-slate-500">{ROLE[admin.role]}</span></span>
          <UserCog className="h-4 w-4 text-slate-400" />
        </NavLink>
        <button onClick={logout} className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-red-50 hover:text-red-700"><LogOut className="h-4 w-4" />Sign out</button>
      </div>
    </nav>
  );
  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-slate-900/40" />
          <aside className="absolute inset-y-0 left-0 w-72 bg-white" onClick={(e) => e.stopPropagation()}>{sidebar}</aside>
        </div>
      )}
      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:hidden">
        <button onClick={() => setOpen((o) => !o)} aria-label="Menu" className="rounded p-1.5 hover:bg-slate-100">{open ? <X /> : <Menu />}</button>
        <span className="font-extrabold text-brand-red">Sri Velavan Admin</span>
      </header>
      <main className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8"><Outlet /></main>
    </div>
  );
}
