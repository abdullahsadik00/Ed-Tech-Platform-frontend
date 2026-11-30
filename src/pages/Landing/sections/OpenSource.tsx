import { Bug, BookText, GitFork, GitPullRequest, Lightbulb, Star, Code2, HeartHandshake } from 'lucide-react';
import { repoLinks, site, type RepoKey } from '@/config/site';
import { useContributors, useRecentCommits, useRepoStats } from '@/hooks/queries/use-github';
import { GitHubError, timeAgo, type RepoStats } from '@/lib/github';
import { SectionHeader } from '../parts';

const fe = repoLinks('frontend');
const number = new Intl.NumberFormat('en');

function errorText(error: unknown) {
  return error instanceof GitHubError && error.rateLimited
    ? 'GitHub is rate-limiting requests from your network right now.'
    : 'Live numbers from GitHub could not be loaded.';
}

function RepoCard({ repoKey, stats, loading }: { repoKey: RepoKey; stats?: RepoStats; loading: boolean }) {
  const repo = site.repos[repoKey];
  const links = repoLinks(repoKey);
  const value = (n: number | undefined) => (loading ? '…' : typeof n === 'number' ? number.format(n) : '—');
  return (
    <div className="border-t border-zinc-700 pt-5">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="font-mono text-sm text-white">
          <a href={links.root} className="hover:underline">
            {repo.owner}/{repo.name}
          </a>
        </h3>
        <span className="text-xs text-zinc-400">{repo.label}</span>
      </div>
      <p className="mt-2 text-sm text-zinc-400">{repo.description}</p>
      <dl className="mt-5 grid grid-cols-3 gap-4" aria-busy={loading}>
        <div>
          <dt className="text-xs text-zinc-400">Stars</dt>
          <dd className="mt-1 font-display text-2xl text-white tabular-nums">
            <a href={links.stargazers} className="hover:underline">{value(stats?.stars)}</a>
          </dd>
        </div>
        <div>
          <dt className="text-xs text-zinc-400">Forks</dt>
          <dd className="mt-1 font-display text-2xl text-white tabular-nums">{value(stats?.forks)}</dd>
        </div>
        <div>
          <dt className="text-xs text-zinc-400">Open issues &amp; PRs</dt>
          <dd className="mt-1 font-display text-2xl text-white tabular-nums">
            <a href={links.issues} className="hover:underline">{value(stats?.openIssues)}</a>
          </dd>
        </div>
      </dl>
      {stats && <p className="mt-3 text-xs text-zinc-400">Last push {timeAgo(stats.pushedAt)}</p>}
    </div>
  );
}

function Contributors() {
  const { data, isLoading, isError } = useContributors();
  if (isLoading) return <p className="text-sm text-zinc-400" role="status">Loading contributors…</p>;
  if (isError || !data) return <p className="text-sm text-zinc-400"><a className="underline underline-offset-4" href={fe.contributors}>See contributors on GitHub</a></p>;
  if (data.length === 0) return <p className="text-sm text-zinc-400">No contributors yet. You could be the first.</p>;
  return (
    <ul className="flex flex-wrap gap-3">
      {data.slice(0, 24).map((c) => (
        <li key={c.login}>
          <a href={c.url} className="group flex items-center gap-2 rounded-full bg-zinc-800 py-1 pl-1 pr-3 text-sm text-zinc-200 hover:bg-zinc-700">
            <img src={`${c.avatarUrl}${c.avatarUrl.includes("?") ? "&" : "?"}s=56`} alt="" width={28} height={28} loading="lazy" className="h-7 w-7 rounded-full bg-zinc-700" />
            <span>{c.login}</span>
            <span className="text-xs text-zinc-400 tabular-nums">{c.contributions}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function RecentActivity() {
  const { data, isLoading, isError } = useRecentCommits();
  if (isLoading) return <p className="text-sm text-zinc-400" role="status">Loading recent commits…</p>;
  if (isError || !data) return <p className="text-sm text-zinc-400"><a className="underline underline-offset-4" href={fe.commits}>See recent commits on GitHub</a></p>;
  return (
    <ol className="divide-y divide-zinc-800">
      {data.map((c) => (
        <li key={c.sha} className="flex gap-3 py-3 text-sm">
          <span className="w-16 flex-none font-mono text-xs leading-5 text-zinc-500">{site.repos[c.repo].label}</span>
          <a href={c.url} className="min-w-0 flex-1 truncate text-zinc-200 hover:underline" title={c.message}>
            {c.message}
          </a>
          <span className="flex-none text-xs leading-5 text-zinc-500">{c.date ? timeAgo(c.date) : ''}</span>
        </li>
      ))}
    </ol>
  );
}

const WAYS = [
  { icon: Star, title: 'Star the repository', body: 'The simplest way to help others find the project.', href: fe.stargazers, cta: 'Star' },
  { icon: GitFork, title: 'Fork and explore', body: 'Run both apps locally with the setup guide and poke around.', href: fe.fork, cta: 'Fork' },
  { icon: Bug, title: 'Report a bug', body: 'Something broken? A short report with steps to reproduce goes a long way.', href: fe.newBug, cta: 'Open a bug report' },
  { icon: Lightbulb, title: 'Suggest a feature', body: 'Tell us what learners, teachers or schools need next.', href: fe.newFeature, cta: 'Suggest a feature' },
  { icon: GitPullRequest, title: 'Send a pull request', body: 'Pick an open issue, keep the change focused, and include tests.', href: fe.issues, cta: 'Browse open issues' },
  { icon: BookText, title: 'Improve the docs', body: 'Setup notes, architecture and API reference all live in the repo.', href: fe.tree('docs'), cta: 'Open the docs' },
];

export function OpenSource() {
  const { data, isLoading, isError, error } = useRepoStats();
  const byKey = (k: RepoKey) => data?.find((r) => r.key === k);

  return (
    <section aria-labelledby="open-source" className="bg-zinc-950 text-zinc-100">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <SectionHeader
          id="open-source"
          index="06"
          label="Open source"
          tone="dark"
          title={<span className="text-white">Everyone can read it. Anyone can improve it.</span>}
          intro="EdTech is developed in public across two repositories. The numbers below come live from GitHub."
        />

        <div className="mt-12 grid gap-10 md:grid-cols-2">
          {(Object.keys(site.repos) as RepoKey[]).map((k) => (
            <div key={k} className="min-w-0">
              <RepoCard repoKey={k} stats={byKey(k)} loading={isLoading} />
            </div>
          ))}
        </div>
        {isError && (
          <p className="mt-4 text-sm text-zinc-400" role="status">
            {errorText(error)} The repositories are still one click away above.
          </p>
        )}

        {/* min-w-0: let long commit messages truncate instead of widening the column */}
        <div className="mt-16 grid gap-12 lg:grid-cols-2">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-zinc-400">Contributors</h3>
            <div className="mt-5"><Contributors /></div>
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-zinc-400">Recent activity</h3>
            <div className="mt-3"><RecentActivity /></div>
          </div>
        </div>

        <div className="mt-16">
          <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.12em] text-zinc-400">
            <HeartHandshake className="h-4 w-4" aria-hidden="true" /> Ways to contribute
          </h3>
          <ul className="mt-6 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {WAYS.map((w) => (
              <li key={w.title} className="flex gap-4">
                <w.icon className="mt-0.5 h-5 w-5 flex-none text-zinc-400" aria-hidden="true" />
                <div>
                  <p className="font-medium text-white">{w.title}</p>
                  <p className="mt-1 text-sm text-zinc-400">{w.body}</p>
                  <a href={w.href} className="mt-2 inline-block text-sm font-medium text-blue-300 underline-offset-4 hover:underline">
                    {w.cta} →
                  </a>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-zinc-800 pt-6 text-sm text-zinc-400">
            <Code2 className="h-4 w-4" aria-hidden="true" />
            <a className="underline underline-offset-4 hover:text-white" href={fe.file('CONTRIBUTING.md')}>Contributing guide</a>
            <a className="underline underline-offset-4 hover:text-white" href={fe.file('CODE_OF_CONDUCT.md')}>Code of conduct</a>
            <a className="underline underline-offset-4 hover:text-white" href={fe.file('README.md')}>Frontend README</a>
            <a className="underline underline-offset-4 hover:text-white" href={repoLinks('backend').file('README.md')}>Backend README</a>
          </p>
        </div>
      </div>
    </section>
  );
}
