import { GITHUB_API, site, type RepoKey } from '@/config/site';

// Public GitHub data for the landing page, read from the unauthenticated REST API
// (60 requests/hour per visitor IP). Results are cached in sessionStorage for
// CACHE_MS so a visitor browsing around doesn't spend that budget. Nothing is
// invented: if GitHub can't be reached, callers get an error and show a fallback.

export type RepoStats = {
  key: RepoKey;
  fullName: string;
  url: string;
  stars: number;
  forks: number;
  /** GitHub counts open pull requests as issues; the UI labels this "open issues & PRs". */
  openIssues: number;
  pushedAt: string;
};

export type Contributor = { login: string; avatarUrl: string; url: string; contributions: number };

export type Commit = { sha: string; message: string; date: string; url: string; repo: RepoKey; author: string | null };

export class GitHubError extends Error {
  constructor(message: string, public rateLimited = false) {
    super(message);
    this.name = 'GitHubError';
  }
}

const CACHE_MS = 10 * 60 * 1000;

function readCache<T>(key: string): T | undefined {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return undefined;
    const { at, value } = JSON.parse(raw) as { at: number; value: T };
    return Date.now() - at < CACHE_MS ? value : undefined;
  } catch {
    return undefined;
  }
}

function writeCache(key: string, value: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), value }));
  } catch {
    // Storage full or blocked (private mode): caching is optional.
  }
}

async function getJson<T>(path: string): Promise<T> {
  // Plain fetch, not the app's API client: no cookies, no X-Org-Id, nothing private.
  const res = await fetch(`${GITHUB_API}${path}`, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) {
    const limited = (res.status === 403 || res.status === 429) && res.headers.get('x-ratelimit-remaining') === '0';
    throw new GitHubError(limited ? 'GitHub rate limit reached' : `GitHub responded ${res.status}`, limited);
  }
  return res.json() as Promise<T>;
}

async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = readCache<T>(key);
  if (hit !== undefined) return hit;
  const value = await load();
  writeCache(key, value);
  return value;
}

const repoPath = (key: RepoKey) => `/repos/${site.repos[key].owner}/${site.repos[key].name}`;
const keys = Object.keys(site.repos) as RepoKey[];

type ApiRepo = { full_name: string; html_url: string; stargazers_count: number; forks_count: number; open_issues_count: number; pushed_at: string };
type ApiContributor = { login: string; avatar_url: string; html_url: string; contributions: number; type: string };
type ApiCommit = { sha: string; html_url: string; commit: { message: string; author: { name: string; date: string } | null }; author: { login: string } | null };

export function fetchRepoStats(): Promise<RepoStats[]> {
  return cached('gh:repos', () =>
    Promise.all(
      keys.map(async (key) => {
        const r = await getJson<ApiRepo>(repoPath(key));
        return {
          key,
          fullName: r.full_name,
          url: r.html_url,
          stars: r.stargazers_count,
          forks: r.forks_count,
          openIssues: r.open_issues_count,
          pushedAt: r.pushed_at,
        };
      })
    )
  );
}

/** Human contributors across both repositories, merged by login, most contributions first. */
export function fetchContributors(): Promise<Contributor[]> {
  return cached('gh:contributors', async () => {
    const lists = await Promise.all(keys.map((key) => getJson<ApiContributor[]>(`${repoPath(key)}/contributors?per_page=30`)));
    const byLogin = new Map<string, Contributor>();
    for (const c of lists.flat()) {
      if (c.type === 'Bot') continue;
      const prev = byLogin.get(c.login);
      byLogin.set(c.login, {
        login: c.login,
        avatarUrl: c.avatar_url,
        url: c.html_url,
        contributions: (prev?.contributions ?? 0) + c.contributions,
      });
    }
    return [...byLogin.values()].sort((a, b) => b.contributions - a.contributions);
  });
}

/** The most recent commits on the default branches of both repositories. */
export function fetchRecentCommits(limit = 5): Promise<Commit[]> {
  return cached(`gh:commits:${limit}`, async () => {
    const lists = await Promise.all(
      keys.map(async (key) =>
        (await getJson<ApiCommit[]>(`${repoPath(key)}/commits?per_page=${limit}`)).map<Commit>((c) => ({
          sha: c.sha,
          message: c.commit.message.split('\n')[0],
          date: c.commit.author?.date ?? '',
          url: c.html_url,
          repo: key,
          author: c.author?.login ?? c.commit.author?.name ?? null,
        }))
      )
    );
    return lists.flat().sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
  });
}

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
];

/** "3 days ago", "yesterday", "just now". */
export function timeAgo(iso: string, now = Date.now()): string {
  const seconds = Math.round((new Date(iso).getTime() - now) / 1000);
  if (!Number.isFinite(seconds)) return '';
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
  }
  return 'just now';
}
