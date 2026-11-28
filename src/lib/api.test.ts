import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError, setUnauthorizedHandler } from './api';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** fetch mock that answers in sequence and records each call. */
function fetchSequence(...responses: Response[]) {
  const mock = vi.fn();
  responses.forEach((r) => mock.mockResolvedValueOnce(r));
  vi.stubGlobal('fetch', mock);
  return mock;
}

describe('api client (cookie sessions)', () => {
  const onUnauthorized = vi.fn();
  let unregister: () => void;

  beforeEach(() => {
    unregister = setUnauthorizedHandler(onUnauthorized);
  });
  afterEach(() => {
    unregister();
    vi.unstubAllGlobals();
    onUnauthorized.mockReset();
  });

  it('sends cookies, never an Authorization header', async () => {
    const mock = fetchSequence(json(200, { success: true, data: { ok: 1 } }));
    await expect(api.get('/api/x')).resolves.toEqual({ success: true, data: { ok: 1 } });
    const [, init] = mock.mock.calls[0];
    expect(init.credentials).toBe('include');
    expect(init.headers.Authorization).toBeUndefined();
  });

  it('on 401, refreshes once and retries the original request', async () => {
    const mock = fetchSequence(
      json(401, { message: 'Invalid or expired session' }),
      json(200, { success: true }),           // POST /api/auth/refresh
      json(200, { success: true, data: 7 })   // retried request
    );
    await expect(api.get('/api/enrollments/me')).resolves.toEqual({ success: true, data: 7 });
    expect(mock.mock.calls.map(([url]) => url)).toEqual(['/api/enrollments/me', '/api/auth/refresh', '/api/enrollments/me']);
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('signs out when the refresh fails', async () => {
    fetchSequence(json(401, { message: 'expired' }), json(401, { message: 'Invalid or expired session' }));
    const err = await api.get('/api/enrollments/me').catch((e) => e);
    expect(err).toMatchObject({ name: 'ApiError', status: 401 });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('shares one refresh between concurrent requests', async () => {
    let resolveRefresh!: (r: Response) => void;
    const mock = vi.fn((url: string) => {
      if (url === '/api/auth/refresh') return new Promise<Response>((r) => (resolveRefresh = r));
      const call = mock.mock.calls.filter(([u]) => u === url).length;
      return Promise.resolve(call === 1 ? json(401, {}) : json(200, { success: true, data: url }));
    });
    vi.stubGlobal('fetch', mock);

    const both = Promise.all([api.get('/api/a'), api.get('/api/b')]);
    await vi.waitFor(() => expect(mock.mock.calls.some(([u]) => u === '/api/auth/refresh')).toBe(true));
    resolveRefresh(json(200, { success: true }));
    await expect(both).resolves.toEqual([{ success: true, data: '/api/a' }, { success: true, data: '/api/b' }]);
    expect(mock.mock.calls.filter(([u]) => u === '/api/auth/refresh')).toHaveLength(1);
  });

  it('a failed login is a plain 401: no refresh, no sign-out', async () => {
    const mock = fetchSequence(json(401, { message: 'Invalid email or password' }));
    await expect(api.post('/api/auth/login', {})).rejects.toMatchObject({ status: 401, message: 'Invalid email or password' });
    expect(mock).toHaveBeenCalledTimes(1);
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('does not sign out on 403', async () => {
    fetchSequence(json(403, { message: 'Insufficient permissions' }));
    await expect(api.get('/api/x')).rejects.toMatchObject({ status: 403 });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('keeps field-level validation errors', async () => {
    const errors = [{ field: 'limit', message: 'Too big' }];
    fetchSequence(json(400, { hasError: true, message: 'Validation failed', errors }));
    await expect(api.get('/api/x')).rejects.toMatchObject({ status: 400, errors });
  });

  it('turns a non-JSON gateway error into a readable ApiError', async () => {
    fetchSequence(new Response('<html>Bad Gateway</html>', { status: 502 }));
    const err = await api.get('/api/x').catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 502, message: 'Request failed (502)' });
  });

  it('rejects a 2xx response that is not JSON', async () => {
    fetchSequence(new Response('oops', { status: 200 }));
    await expect(api.get('/api/x')).rejects.toMatchObject({ message: 'Unexpected response from the server' });
  });
});
