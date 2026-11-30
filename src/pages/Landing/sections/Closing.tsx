import { Link } from 'react-router-dom';
import { BookOpen } from 'lucide-react';
import { maintainerUrl, repoLinks, site } from '@/config/site';
import { useAuth } from '@/hooks/use-auth';
import { useEffectiveRole } from '@/hooks/use-effective-role';
import { homeFor } from '@/lib/redirect';

const fe = repoLinks('frontend');
const be = repoLinks('backend');

export function FinalCta() {
  const { user, status } = useAuth();
  const role = useEffectiveRole();
  const signedIn = !!user && status !== 'anonymous';
  return (
    <section aria-labelledby="start" className="border-b border-zinc-200">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-4 py-20 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:py-24">
        <div className="max-w-2xl">
          <h2 id="start" className="font-display text-3xl font-semibold leading-tight tracking-tight text-zinc-950 sm:text-4xl">
            Start with one lesson. Or one pull request.
          </h2>
          <p className="mt-4 text-lg text-zinc-600">Learn something today, put your course in front of learners, or help build the platform itself.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to={signedIn ? homeFor(role) : '/signup'}
            className="rounded-md bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800"
          >
            {signedIn ? 'Go to your dashboard' : 'Create a free account'}
          </Link>
          <a href={fe.root} className="rounded-md border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-900 hover:border-zinc-400">
            Contribute on GitHub
          </a>
        </div>
      </div>
    </section>
  );
}

const COLUMNS = [
  {
    title: 'Product',
    links: [
      { to: '/courses', label: 'Browse courses' },
      { to: '/signup', label: 'Create an account' },
      { to: '/login', label: 'Sign in' },
      { to: '/student/teach', label: 'Teach on EdTech' },
    ],
  },
  {
    title: 'Open source',
    links: [
      { href: fe.root, label: 'Frontend repository' },
      { href: be.root, label: 'Backend repository' },
      { href: fe.issues, label: 'Issues' },
      { href: fe.file('CONTRIBUTING.md'), label: 'Contributing guide' },
      { href: fe.file('CODE_OF_CONDUCT.md'), label: 'Code of conduct' },
    ],
  },
  {
    title: 'Documentation',
    links: [
      { href: fe.file('docs/SETUP.md'), label: 'Setup guide' },
      { href: fe.file('docs/ARCHITECTURE.md'), label: 'Architecture' },
      { href: be.file('docs/API.md'), label: 'API reference' },
      { href: fe.file('docs/ENTERPRISE_ROADMAP.md'), label: 'Roadmap' },
      { href: fe.file('PROJECT_STATUS.md'), label: 'Project status' },
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="bg-[#fbfaf7]">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-14 sm:px-6 md:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
        <div>
          <Link to="/" className="flex items-center gap-2 font-semibold text-zinc-950">
            <BookOpen className="h-5 w-5 text-blue-700" aria-hidden="true" />
            {site.name}
          </Link>
          <p className="mt-3 max-w-xs text-sm text-zinc-600">{site.tagline}, for learners, teachers and the organisations that train them.</p>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="text-sm font-semibold text-zinc-950">{col.title}</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-zinc-600">
              {col.links.map((l) => (
                <li key={l.label}>
                  {'to' in l ? (
                    <Link to={l.to} className="hover:text-zinc-950">{l.label}</Link>
                  ) : (
                    <a href={l.href} className="hover:text-zinc-950">{l.label}</a>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-zinc-200">
        <p className="mx-auto max-w-6xl px-4 py-6 text-xs text-zinc-500 sm:px-6">
          © {new Date().getFullYear()} {site.name} contributors. Maintained by{' '}
          <a href={maintainerUrl} className="underline underline-offset-4 hover:text-zinc-800">@{site.maintainer}</a> and the community.
          <span className="mx-2" aria-hidden="true">·</span>
          <Link to="/privacy" className="underline underline-offset-4 hover:text-zinc-800">Privacy</Link>
          <span className="mx-2" aria-hidden="true">·</span>
          <Link to="/terms" className="underline underline-offset-4 hover:text-zinc-800">Terms</Link>
        </p>
      </div>
    </footer>
  );
}
