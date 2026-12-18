const BASE = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, '') || '';

export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string, public fields?: { field: string; message: string }[], public details?: unknown) { super(message); }
}
let csrf: string | null = null;
async function token() {
  if (!csrf) csrf = (await (await fetch(`${BASE}/api/csrf-token`, { credentials: 'include' })).json()).csrfToken;
  return csrf!;
}
let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };

async function handle<T>(res: Response, path: string): Promise<T> {
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/admin/auth/login')) onUnauthorized?.();
    if (res.status === 403 && /Security token/.test(data?.error?.message ?? '')) csrf = null;
    throw new ApiError(res.status, data?.error?.message || `Request failed (${res.status})`, data?.error?.code, data?.error?.fields, data?.error?.details);
  }
  return data as T;
}

export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown; query?: Record<string, unknown> } = {}): Promise<T> {
  const method = opts.method ?? (opts.body !== undefined ? 'POST' : 'GET');
  const qs = opts.query ? '?' + new URLSearchParams(Object.entries(opts.query).filter(([, v]) => v !== '' && v !== undefined && v !== null).map(([k, v]) => [k, String(v)])).toString() : '';
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') headers['X-CSRF-Token'] = await token();
  let res: Response;
  try {
    res = await fetch(`${BASE}/api${path}${qs}`, { method, headers, credentials: 'include', body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined });
  } catch { throw new ApiError(0, 'Cannot reach the server. Check your connection.'); }
  return handle<T>(res, path);
}

export async function upload<T = { url: string }>(path: string, file: File): Promise<T> {
  const fd = new FormData(); fd.append('image', file);
  const res = await fetch(`${BASE}/api${path}`, { method: 'POST', credentials: 'include', headers: { 'X-CSRF-Token': await token() }, body: fd });
  return handle<T>(res, path);
}

export async function download(path: string, query: Record<string, unknown>, filename: string) {
  const qs = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== '' && v != null).map(([k, v]) => [k, String(v)])).toString();
  const res = await fetch(`${BASE}/api${path}?${qs}`, { credentials: 'include' });
  if (!res.ok) throw new ApiError(res.status, 'Download failed');
  const blob = await res.blob();
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  // Revoking synchronously can cancel the download in some browsers (e.g. Firefox) – release it a little later
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
