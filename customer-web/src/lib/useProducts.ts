import { useEffect, useState } from 'react';
import { api } from './api';
import type { AutoCategory, GoldType } from './types';

export function useAutoCategories() {
  const [data, setData] = useState<AutoCategory[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { api<{ categories: AutoCategory[] }>('/public/auto-finance').then((d) => setData(d.categories)).catch((e) => setError(e.message)); }, []);
  return { data, error };
}
export function useGoldTypes() {
  const [data, setData] = useState<GoldType[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { api<{ loanTypes: GoldType[] }>('/public/gold-loan').then((d) => setData(d.loanTypes)).catch((e) => setError(e.message)); }, []);
  return { data, error };
}
