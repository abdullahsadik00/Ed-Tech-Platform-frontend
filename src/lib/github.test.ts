import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchContributors, fetchRecentCommits, fetchRepoStats, GitHubError, timeAgo } from './github';

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });

const repo = (name: string, stars: number) => ({
  full_name: `abdullahsadik00/${name}`,
  html_url: `https://github.com/abdullahsadik00/${name}`,
  stargazers_count: stars,
  forks_count: 3,
  open_issues_count: 4,
  pushed_at: '2026-11-29T05:43:27Z',
});

/** Minimal in-memory Web Storage for the node test environment. */
function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() { return data.size; },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, String(v)),
  };
}

describe('GitHub data for the landing page', () => {
  beforeEach(() => vi.stubGlobal('sessionStorage', memoryStorage()));
  afterEach(() => vi.unstubAllGlobals());

  it('reads real repository stats for both repositories', async () => {
    const fetchMock = vi.fn((url: string) =>
      Promise.resolve(json(url.endsWith('frontend') ? repo('Ed-Tech-Platform-frontend', 2) : repo('Ed-Tech-Platform-backend', 1)))
    );
    vi.stubGlobal('fetch', fetchMock);
    const stats = await fetchRepoStats();
    expect(stats.map((s) => [s.key, s.stars])).toEqual([['frontend', 2], ['backend', 1]]);
    expect(fetchMock.mock.calls.map(([u]) => u)).toEqual([
      'https://api.github.com/repos/abdullahsadik00/Ed-Tech-Platform-frontend',
      'https://api.github.com/repos/abdullahsadik00/Ed-Tech-Platform-backend',
    ]);
  });

  it('caches results for the session so repeat visits spend no API budget', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(json(repo('x', 5))));
    vi.stubGlobal('fetch', fetchMock);
    await fetchRepoStats();
    await fetchRepoStats();
    expect(fetchMock).toHaveBeenCalledTimes(2); // one per repository, then served from cache
  });

  it('never sends cookies or app headers to GitHub', async () => {
    const fetchMock = vi.fn(() => Promise.resolve(json(repo('x', 5))));
    vi.stubGlobal('fetch', fetchMock);
    await fetchRepoStats();
    const init = (fetchMock.mock.calls[0] as unknown[])[1] as RequestInit;
    expect(init.credentials).toBeUndefined();
    expect(JSON.stringify(init.headers)).not.toMatch(/X-Org-Id|Authorization/i);
  });

  it('reports rate limiting distinctly so the UI can explain it', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(json({ message: 'API rate limit exceeded' }, 403, { 'x-ratelimit-remaining': '0' }))));
    const err = await fetchRepoStats().catch((e) => e);
    expect(err).toBeInstanceOf(GitHubError);
    expect(err.rateLimited).toBe(true);
  });

  it('fails (rather than inventing numbers) when GitHub is unreachable', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));
    await expect(fetchRepoStats()).rejects.toThrow();
    expect(sessionStorage.getItem('gh:repos')).toBeNull();
  });

  it('merges contributors across repositories and skips bots', async () => {
    vi.stubGlobal('fetch', vi.fn((url: string) =>
      Promise.resolve(json(url.includes('frontend')
        ? [{ login: 'abdullahsadik00', avatar_url: 'a', html_url: 'h', contributions: 33, type: 'User' }, { login: 'sk-zayn', avatar_url: 'b', html_url: 'h2', contributions: 3, type: 'User' }, { login: 'dependabot[bot]', avatar_url: 'c', html_url: 'h3', contributions: 9, type: 'Bot' }]
        : [{ login: 'abdullahsadik00', avatar_url: 'a', html_url: 'h', contributions: 11, type: 'User' }]))
    ));
    const people = await fetchContributors();
    expect(people.map((p) => [p.login, p.contributions])).toEqual([['abdullahsadik00', 44], ['sk-zayn', 3]]);
  });

  it('interleaves recent commits from both repositories, newest first', async () => {
    const commit = (sha: string, date: string, message: string) => ({
      sha, html_url: `https://github.com/c/${sha}`, author: { login: 'abdullahsadik00' }, commit: { message, author: { name: 'Sadik', date } },
    });
    vi.stubGlobal('fetch', vi.fn((url: string) =>
      Promise.resolve(json(url.includes('frontend')
        ? [commit('f1', '2026-11-29T05:00:00Z', 'feat: switcher\n\nbody'), commit('f2', '2026-11-27T05:00:00Z', 'docs: x')]
        : [commit('b1', '2026-11-28T05:00:00Z', 'fix: limiter')]))
    ));
    const commits = await fetchRecentCommits(3);
    expect(commits.map((c) => [c.sha, c.repo, c.message])).toEqual([
      ['f1', 'frontend', 'feat: switcher'],
      ['b1', 'backend', 'fix: limiter'],
      ['f2', 'frontend', 'docs: x'],
    ]);
  });
});

describe('timeAgo', () => {
  const now = Date.parse('2026-11-29T12:00:00Z');
  it.each([
    ['2026-11-29T11:59:30Z', 'just now'],
    ['2026-11-29T10:00:00Z', '2 hours ago'],
    ['2026-11-28T12:00:00Z', 'yesterday'],
    ['2026-11-15T12:00:00Z', '2 weeks ago'],
  ])('%s -> %s', (iso, expected) => {
    expect(timeAgo(iso, now)).toBe(expected);
  });
});
