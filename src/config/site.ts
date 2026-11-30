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
