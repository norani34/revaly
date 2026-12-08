import type { ApiErrorBody } from './types';

/**
 * Connection settings.
 *  - No API configured  → PREVIEW mode: sample listings stored in the browser,
 *                          every AI capability reports "not connected" (never simulated).
 *  - API configured     → all calls go to `${base}/api/...` as documented in the Detailed Design.
 *
 * The base URL can come from VITE_API_BASE_URL at build time or be set at runtime
 * from the "Connection" dialog (stored in localStorage).
 */
const LS_KEY = 'ec.apiBase';

export function getApiBase(): string | null {
  const runtime = typeof localStorage !== 'undefined' ? localStorage.getItem(LS_KEY) : null;
  if (runtime !== null) return runtime.trim() === '' ? null : runtime.trim().replace(/\/+$/, '');
  const env = import.meta.env.VITE_API_BASE_URL as string | undefined;
  return env && env.trim() ? env.trim().replace(/\/+$/, '') : null;
}

export function setApiBase(url: string | null) {
  if (url && url.trim()) localStorage.setItem(LS_KEY, url.trim());
  else localStorage.setItem(LS_KEY, '');
  window.dispatchEvent(new Event('ec:connection-changed'));
}

export function isPreviewMode() {
  return getApiBase() === null;
}

export class ApiError extends Error {
  status: number;
  code: string;
  details: { field: string; issue: string }[];
  requestId?: string;
  constructor(status: number, code: string, message: string, details: { field: string; issue: string }[] = [], requestId?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
    this.requestId = requestId;
  }
}

/** Thrown when a capability has no reachable service. The UI shows an honest "unavailable" state. */
export class ServiceUnavailableError extends Error {
  capability: string;
  reason: 'not_connected' | 'unreachable' | 'server_error';
  constructor(capability: string, reason: 'not_connected' | 'unreachable' | 'server_error', message?: string) {
    super(message ?? `${capability} is unavailable (${reason})`);
    this.name = 'ServiceUnavailableError';
    this.capability = capability;
    this.reason = reason;
  }
}

type Query = Record<string, string | number | undefined | null>;

function buildUrl(path: string, query?: Query) {
  const base = getApiBase() ?? '';
  const url = new URL(base + path, window.location.origin);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

export async function http<T>(
  capability: string,
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  opts: { query?: Query; body?: unknown; form?: FormData; signal?: AbortSignal } = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(buildUrl(path, opts.query), {
      method,
      credentials: 'include',
      signal: opts.signal,
      headers: opts.form ? undefined : { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: opts.form ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new ServiceUnavailableError(capability, 'unreachable');
  }

  if (res.status === 503 || res.status === 502 || res.status === 504) {
    throw new ServiceUnavailableError(capability, 'server_error');
  }
  if (!res.ok) {
    let body: ApiErrorBody | null = null;
    try {
      body = (await res.json()) as ApiErrorBody;
    } catch {
      /* non-JSON error */
    }
    if (res.status >= 500) throw new ServiceUnavailableError(capability, 'server_error', body?.error?.message);
    throw new ApiError(
      res.status,
      body?.error?.code ?? `HTTP_${res.status}`,
      body?.error?.message ?? res.statusText,
      body?.error?.details ?? [],
      body?.error?.request_id,
    );
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
