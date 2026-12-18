/** Small fetch wrapper: cookies + CSRF token + typed errors. */
const BASE = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, '') || '';

export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string, public fields?: { field: string; message: string }[]) {
    super(message);
  }
}

let csrfToken: string | null = null;
async function getCsrf() {
  if (csrfToken) return csrfToken;
  const r = await fetch(`${BASE}/api/csrf-token`, { credentials: 'include' });
  csrfToken = (await r.json()).csrfToken;
  return csrfToken!;
}

export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const method = opts.method ?? (opts.body !== undefined ? 'POST' : 'GET');
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') headers['X-CSRF-Token'] = await getCsrf();
  let res: Response;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method, headers, credentials: 'include', signal: opts.signal,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new ApiError(0, 'Cannot reach the server. Check your internet connection and try again.');
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 403 && data?.error?.code === 'FORBIDDEN' && /Security token/.test(data.error.message)) csrfToken = null;
    throw new ApiError(res.status, data?.error?.message || 'Something went wrong', data?.error?.code, data?.error?.fields);
  }
  return data as T;
}
