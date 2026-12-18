import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '../lib/api';
import type { Customer } from '../lib/types';
import type { CalcLogin } from '../lib/calculatorLogin';

type Ctx = {
  /** Signed in with name + mobile (no OTP): opens the EMI calculator, and a loan's status when its reference number is given */
  visitor: CalcLogin | null; setVisitor: (v: CalcLogin | null) => void;
  /** Older OTP session, still honoured until it ends */
  customer: Customer | null; loading: boolean; refresh: () => Promise<void>; logout: () => Promise<void>; setCustomer: (c: Customer | null) => void };
const AuthCtx = createContext<Ctx>({ visitor: null, setVisitor: () => {}, customer: null, loading: true, refresh: async () => {}, logout: async () => {}, setCustomer: () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [visitor, setVisitor] = useState<CalcLogin | null>(null);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    const [c, v] = await Promise.all([
      api<{ customer: Customer }>('/customer/me').then((r) => r.customer).catch(() => null),
      api<{ login: CalcLogin | null }>('/public/calculator-login').then((r) => r.login).catch(() => null),
    ]);
    setCustomer(c); setVisitor(v); setLoading(false);
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  /** Ends both logins, so nothing of the customer stays on a shared phone */
  const logout = async () => {
    await Promise.all([api('/customer/auth/logout', { method: 'POST', body: {} }), api('/public/calculator-login', { method: 'DELETE' })].map((p) => p.catch(() => {})));
    setCustomer(null); setVisitor(null);
  };
  return <AuthCtx.Provider value={{ visitor, setVisitor, customer, loading, refresh, logout, setCustomer }}>{children}</AuthCtx.Provider>;
}
export const useAuth = () => useContext(AuthCtx);
