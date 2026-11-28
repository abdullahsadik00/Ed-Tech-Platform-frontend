import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError, setUnauthorizedHandler } from './api';
import { useAuth } from '@/hooks/use-auth';

const respond = (status: number, body: string, contentType = 'application/json') =>
  vi.fn().mockResolvedValue(new Response(body, { status, headers: { 'Content-Type': contentType } }));

describe('api client', () => {
  const onUnauthorized = vi.fn();
  let unregister: () => void;

  beforeEach(() => {
    unregister = setUnauthorizedHandler(onUnauthorized);
    useAuth.setState({ token: 'tok', isAuthenticated: true, user: null });
  });
  afterEach(() => {
    unregister();
    vi.unstubAllGlobals();
    onUnauthorized.mockReset();
  });

  it('sends the bearer token and returns parsed JSON', async () => {
    const fetchMock = respond(200, JSON.stringify({ success: true, data: { ok: 1 } }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(api.get('/api/x')).resolves.toEqual({ success: true, data: { ok: 1 } });
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer tok');
  });

  it('on 401 with a token, notifies the session handler and throws ApiError(401)', async () => {
    vi.stubGlobal('fetch', respond(401, JSON.stringify({ hasError: true, message: 'Invalid token', errors: [] })));
    const err = await api.get('/api/x').catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 401, message: 'Invalid token' });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('on 401 without a token (e.g. bad login), does not trigger sign-out', async () => {
    useAuth.setState({ token: null, isAuthenticated: false });
    vi.stubGlobal('fetch', respond(401, JSON.stringify({ message: 'Invalid email or password' })));
    await expect(api.post('/api/auth/login', {})).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('does not sign out on 403', async () => {
    vi.stubGlobal('fetch', respond(403, JSON.stringify({ message: 'Insufficient permissions' })));
    await expect(api.get('/api/x')).rejects.toMatchObject({ status: 403 });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('keeps field-level validation errors', async () => {
    const errors = [{ field: 'limit', message: 'Too big' }];
    vi.stubGlobal('fetch', respond(400, JSON.stringify({ hasError: true, message: 'Validation failed', errors })));
    await expect(api.get('/api/x')).rejects.toMatchObject({ status: 400, errors });
  });

  it('turns a non-JSON gateway error into a readable ApiError instead of a SyntaxError', async () => {
    vi.stubGlobal('fetch', respond(502, '<html>Bad Gateway</html>', 'text/html'));
    await expect(api.get('/api/x')).rejects.toMatchObject({ name: 'ApiError', status: 502, message: 'Request failed (502)' });
  });

  it('rejects a 2xx response that is not JSON', async () => {
    vi.stubGlobal('fetch', respond(200, 'oops', 'text/plain'));
    await expect(api.get('/api/x')).rejects.toMatchObject({ message: 'Unexpected response from the server' });
  });
});
