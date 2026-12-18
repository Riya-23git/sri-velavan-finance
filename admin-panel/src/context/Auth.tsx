import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, setUnauthorizedHandler } from '../lib/api';

export type Admin = { id: string; name: string; username: string; mobile: string | null; role: 'SUPER_ADMIN' | 'ADMIN' | 'STAFF'; permissions: string[] };
type Ctx = { admin: Admin | null; loading: boolean; can: (p: string) => boolean; setAdmin: (a: Admin | null) => void; logout: () => Promise<void> };
const C = createContext<Ctx>(null as never);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setUnauthorizedHandler(() => setAdmin(null));
    api<{ admin: Admin }>('/admin/auth/me').then((r) => setAdmin(r.admin)).catch(() => setAdmin(null)).finally(() => setLoading(false));
  }, []);
  const can = useCallback((p: string) => !!admin?.permissions.includes(p), [admin]);
  const logout = async () => { await api('/admin/auth/logout', { method: 'POST', body: {} }).catch(() => {}); setAdmin(null); };
  return <C.Provider value={{ admin, loading, can, setAdmin, logout }}>{children}</C.Provider>;
}
export const useAuth = () => useContext(C);
