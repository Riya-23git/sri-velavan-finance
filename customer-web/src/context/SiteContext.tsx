import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api } from '../lib/api';
import type { SiteData } from '../lib/types';

type Ctx = { site: SiteData | null; error: string | null; reload: () => void };
const SiteCtx = createContext<Ctx>({ site: null, error: null, reload: () => {} });

export function SiteProvider({ children }: { children: ReactNode }) {
  const [site, setSite] = useState<SiteData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    api<SiteData>('/public/site').then((d) => { setSite(d); setError(null); }).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);
  return <SiteCtx.Provider value={{ site, error, reload: load }}>{children}</SiteCtx.Provider>;
}
export const useSite = () => useContext(SiteCtx);
