// Single source of truth for public project links (landing page, footer, community).
// Change the owner or repository names here; nothing else hard-codes GitHub URLs.

export type RepoRef = { owner: string; name: string; label: string; description: string };

export const site = {
  name: 'EdTech',
  tagline: 'The open-source course platform',
  maintainer: 'abdullahsadik00',
  repos: {
    frontend: {
      owner: 'abdullahsadik00',
      name: 'Ed-Tech-Platform-frontend',
      label: 'Frontend',
      description: 'React + TypeScript app: catalog, course player, course builder, dashboards',
    },
    backend: {
      owner: 'abdullahsadik00',
      name: 'Ed-Tech-Platform-backend',
      label: 'Backend',
      description: 'Express + PostgreSQL API: auth, courses, enrollment, progress, organisations',
    },
  } satisfies Record<string, RepoRef>,
  /** The repository the main "Star" and "Contribute" actions point at. */
  primaryRepo: 'frontend' as const,
  /**
   * Where "Book a free pilot" on /coaching goes. Fill in one (WhatsApp wins):
   * whatsapp: full international number, digits only (e.g. '919876543210'); email: an address.
   * Left empty, the button becomes "Create a free account" (/signup).
   */
  pilot: { whatsapp: '919823514449', email: '' } as { whatsapp: string; email: string },
} as const;

export type RepoKey = keyof typeof site.repos;

const GITHUB = 'https://github.com';

/** Links into a repository on GitHub. `path` is relative to the default branch root. */
export function repoLinks(key: RepoKey) {
  const { owner, name } = site.repos[key];
  const root = `${GITHUB}/${owner}/${name}`;
  return {
    root,
    stargazers: `${root}/stargazers`,
    fork: `${root}/fork`,
    issues: `${root}/issues`,
    newBug: `${root}/issues/new?template=bug_report.yml`,
    newFeature: `${root}/issues/new?template=feature_request.yml`,
    goodFirstIssues: `${root}/issues?q=is%3Aopen+label%3A%22good+first+issue%22`,
    pulls: `${root}/pulls`,
    commits: `${root}/commits`,
    contributors: `${root}/graphs/contributors`,
    file: (path: string) => `${root}/blob/HEAD/${path}`,
    tree: (path: string) => `${root}/tree/HEAD/${path}`,
  };
}

export const maintainerUrl = `${GITHUB}/${site.maintainer}`;

/** GitHub REST API base used for public, unauthenticated reads (CSP: connect-src). */
export const GITHUB_API = 'https://api.github.com';

const PILOT_MESSAGE = "Hi, I run a coaching centre and I'd like to try a free 4-week EdTech pilot.";

/** The "Book a free pilot" action: WhatsApp, then email, else sign-up. */
export function pilotAction(): { href: string; label: string; external: boolean } {
  const digits = site.pilot.whatsapp.replace(/\D/g, '');
  if (digits) return { href: `https://wa.me/${digits}?text=${encodeURIComponent(PILOT_MESSAGE)}`, label: 'Book a free pilot on WhatsApp', external: true };
  if (site.pilot.email) {
    const q = `subject=${encodeURIComponent('Free 4-week pilot')}&body=${encodeURIComponent(PILOT_MESSAGE)}`;
    return { href: `mailto:${site.pilot.email}?${q}`, label: 'Book a free pilot', external: true };
  }
  return { href: '/signup', label: 'Create a free account', external: false };
}
