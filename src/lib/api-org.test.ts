import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, setOrgLostHandler } from './api';
import { useOrg } from '@/hooks/use-org';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('api client: organisation context', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    useOrg.getState().reset();
  });

  it('sends no X-Org-Id in the marketplace', async () => {
    const mock = vi.fn().mockResolvedValue(json(200, { success: true }));
    vi.stubGlobal('fetch', mock);
    await api.get('/api/courses');
    expect(mock.mock.calls[0][1].headers['X-Org-Id']).toBeUndefined();
  });

  it('sends the active organisation as X-Org-Id', async () => {
    useOrg.getState().select({ id: 42, name: 'Alpha', role: 'LEARNER' }, '7');
    const mock = vi.fn().mockResolvedValue(json(200, { success: true }));
    vi.stubGlobal('fetch', mock);
    await api.get('/api/courses');
    expect(mock.mock.calls[0][1].headers['X-Org-Id']).toBe('42');
  });

  it('notifies when the API no longer recognises the organisation', async () => {
    const onLost = vi.fn();
    const unregister = setOrgLostHandler(onLost);
    useOrg.getState().select({ id: 42, name: 'Alpha', role: 'LEARNER' }, '7');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(404, { message: 'Organization not found' })));
    await expect(api.get('/api/courses')).rejects.toMatchObject({ status: 404 });
    expect(onLost).toHaveBeenCalledTimes(1);
    unregister();
  });

  it('an ordinary 404 (e.g. a missing course) does not drop the organisation', async () => {
    const onLost = vi.fn();
    const unregister = setOrgLostHandler(onLost);
    useOrg.getState().select({ id: 42, name: 'Alpha', role: 'LEARNER' }, '7');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json(404, { message: 'Course not found' })));
    await expect(api.get('/api/courses/9')).rejects.toMatchObject({ status: 404 });
    expect(onLost).not.toHaveBeenCalled();
    unregister();
  });
});
