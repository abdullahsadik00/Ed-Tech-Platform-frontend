import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Menu, Star, X } from 'lucide-react';
import { repoLinks } from '@/config/site';
import { useRepoStats } from '@/hooks/queries/use-github';
import { useAuth } from '@/hooks/use-auth';
import { useEffectiveRole } from '@/hooks/use-effective-role';
import { homeFor } from '@/lib/redirect';

const LINKS = [
  { href: '#product', label: 'Product' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#organisations', label: 'Organisations' },
  { href: '#open-source', label: 'Open source' },
  { href: '#roadmap', label: 'Roadmap' },
  { href: '#faq', label: 'FAQ' },
];

function GitHubStars() {
  const { data } = useRepoStats();
  const stars = data?.find((r) => r.key === 'frontend')?.stars;
  return (
    <a
      href={repoLinks('frontend').root}
      className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 px-2.5 py-1.5 text-sm text-zinc-700 hover:bg-white hover:text-zinc-900"
    >
      <Star className="h-3.5 w-3.5" aria-hidden="true" />
      <span>Star on GitHub</span>
      {typeof stars === 'number' && (
        <span className="border-l border-zinc-300 pl-1.5 tabular-nums" aria-label={`${stars} stars`}>
          {stars}
        </span>
      )}
    </a>
  );
}

/** Account actions: sign in / get started, or a way back to the app when signed in. */
export function AccountActions({ compact = false }: { compact?: boolean }) {
  const { user, status } = useAuth();
  const role = useEffectiveRole();
  if (user && status !== 'anonymous') {
    return (
      <Link to={homeFor(role)} className="rounded-md bg-zinc-900 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-zinc-800">
        Go to your dashboard
      </Link>
    );
  }
  return (
    <div className={`flex items-center ${compact ? 'gap-2' : 'gap-3'}`}>
      <Link to="/login" className="rounded-md px-2 py-1.5 text-sm font-medium text-zinc-700 hover:text-zinc-950">
        Sign in
      </Link>
      <Link to="/signup" className="rounded-md bg-zinc-900 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-zinc-800">
        Get started
      </Link>
    </div>
  );
}

export function Nav() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-[#fbfaf7]/95 backdrop-blur-sm supports-[backdrop-filter]:bg-[#fbfaf7]/80">
      <nav aria-label="Main" className="mx-auto flex h-14 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2 font-semibold text-zinc-950">
          <BookOpen className="h-5 w-5 text-blue-700" aria-hidden="true" />
          EdTech
        </Link>
        <ul className="hidden items-center gap-5 text-sm text-zinc-600 lg:flex">
          <li>
            <Link to="/coaching" className="font-medium text-blue-700 hover:text-blue-900">For coaching centres</Link>
          </li>
          {LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="hover:text-zinc-950">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="ml-auto hidden items-center gap-3 md:flex">
          <GitHubStars />
          <AccountActions />
        </div>
        <button
          ref={toggle}
          type="button"
          className="ml-auto inline-flex items-center justify-center rounded-md p-2 text-zinc-700 hover:bg-zinc-100 md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
        </button>
      </nav>
      {open && (
        <div id="mobile-menu" className="border-t border-zinc-200 bg-[#fbfaf7] px-4 pb-5 pt-2 md:hidden">
          <ul className="divide-y divide-zinc-200">
            <li>
              <Link to="/coaching" className="block py-3 text-base font-medium text-blue-700" onClick={() => setOpen(false)}>For coaching centres</Link>
            </li>
            {LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="block py-3 text-base text-zinc-800" onClick={() => setOpen(false)}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <AccountActions compact />
            <a href={repoLinks('frontend').root} className="text-sm text-zinc-700 underline underline-offset-4">
              GitHub
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
