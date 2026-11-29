// Same-origin by default: in production the frontend's /api/* is rewritten to the
// backend (vercel.json), and in development Vite proxies it (vite.config.ts). The
// session lives in httpOnly cookies, so this client never sees a token (SEC-03).
import { useOrg } from '@/hooks/use-org';

const BASE_URL = import.meta.env.VITE_API_URL ?? '';

export const ORG_HEADER = 'X-Org-Id';

export type FieldError = { field: string; message: string };

/** An HTTP error from the API, with its status and any field-level validation errors. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors: FieldError[] = []
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let onUnauthorized: (() => void) | null = null;
let onOrgLost: (() => void) | null = null;

/**
 * Registers what to do when the API no longer recognises the active organisation
 * (membership revoked, or the org removed): the app returns to the marketplace.
 */
export function setOrgLostHandler(handler: (() => void) | null) {
  onOrgLost = handler;
  return () => {
    if (onOrgLost === handler) onOrgLost = null;
  };
}

/**
 * Registers what to do when the session can't be renewed: the app signs the user
 * out locally and sends them to the login page. Returns an unregister function.
 */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
  return () => {
    if (onUnauthorized === handler) onUnauthorized = null;
  };
}

// Auth endpoints whose 401 means "wrong credentials" or "no session", not "access
// token expired", so they never trigger a refresh.
const NO_REFRESH = ['/api/auth/login', '/api/auth/signup', '/api/auth/refresh', '/api/auth/logout'];

let refreshInFlight: Promise<boolean> | null = null;

/** Renews the access cookie from the refresh cookie. Concurrent callers share one request. */
function refreshSession(): Promise<boolean> {
  refreshInFlight ??= fetch(`${BASE_URL}/api/auth/refresh`, { method: 'POST', credentials: 'include' })
    .then((res) => res.ok)
    .catch(() => false)
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

async function send(path: string, options: RequestInit) {
  // The active organisation is only a request: the API verifies membership every time.
  const orgId = useOrg.getState().active?.id;
  return fetch(`${BASE_URL}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(orgId ? { [ORG_HEADER]: String(orgId) } : {}),
      ...options.headers,
    },
  });
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let res = await send(path, options);

  // The 15-minute access cookie expired: renew once, then retry the request.
  if (res.status === 401 && !NO_REFRESH.includes(path)) {
    if (await refreshSession()) {
      res = await send(path, options);
    }
    if (res.status === 401) onUnauthorized?.();
  }

  // Gateways can answer with HTML (e.g. 502/504), so don't assume JSON.
  const text = await res.text();
  let data: { message?: string; errors?: FieldError[] } | null = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    if (res.status === 404 && data?.message === 'Organization not found' && useOrg.getState().active) onOrgLost?.();
    throw new ApiError(res.status, data?.message || `Request failed (${res.status})`, data?.errors ?? []);
  }
  if (data === null) {
    throw new ApiError(res.status, 'Unexpected response from the server');
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown = {}) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};
