import { useAuth } from '@/hooks/use-auth';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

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

/**
 * Registers what to do when the API rejects the current session (401): the app
 * signs the user out and sends them to the login page (BUG-04). Returns an
 * unregister function.
 */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
  return () => {
    if (onUnauthorized === handler) onUnauthorized = null;
  };
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = useAuth.getState().token;
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  // Gateways can answer with HTML (e.g. 502/504), so don't assume JSON.
  const text = await res.text();
  let data: { message?: string; errors?: FieldError[] } | null = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    // Only a request that carried a token can mean "your session is no longer valid".
    if (res.status === 401 && token) onUnauthorized?.();
    throw new ApiError(res.status, data?.message || `Request failed (${res.status})`, data?.errors ?? []);
  }
  if (data === null) {
    throw new ApiError(res.status, 'Unexpected response from the server');
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};
