import { repoLinks } from '@/config/site';
import { SectionHeader } from '../parts';

const fe = repoLinks('frontend');
const be = repoLinks('backend');

// Each claim here is checkable in the code or docs it links to.
const PRINCIPLES = [
  {
    title: 'Open by default',
    body: 'The frontend and the API are public on GitHub, along with an audit of the codebase, the roadmap and an honest readiness score.',
    link: { href: fe.tree('docs/audit'), label: 'Read the audit' },
  },
  {
    title: 'Careful with your data',
    body: 'Sessions live in httpOnly cookies, not in page scripts. Videos embed through youtube-nocookie. A strict content security policy, and no ad trackers or analytics scripts.',
    link: { href: fe.file('docs/audit/SECURITY_AUDIT.md'), label: 'Security notes' },
  },
  {
    title: 'Teachers are vetted',
    body: 'Anyone can learn. Publishing to the public catalogue needs an approved application, and only admins can feature a course.',
    link: { href: be.file('docs/API.md'), label: 'How approvals work' },
  },
  {
    title: 'Boring, durable technology',
    body: 'React and TypeScript in the browser; Express, Prisma and PostgreSQL on the server. Easy to read, easy to host, easy to contribute to.',
    link: { href: fe.file('docs/SETUP.md'), label: 'Run it locally' },
  },
];

export function Principles() {
  return (
    <section aria-labelledby="principles" className="border-b border-zinc-200">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <SectionHeader id="principles" index="05" label="What’s different" title="Built in the open, and built to be trusted." />
        <div className="mt-14 grid gap-x-12 gap-y-12 sm:grid-cols-2">
          {PRINCIPLES.map((p, i) => (
            <div key={p.title} className="border-t border-zinc-900 pt-5">
              <p className="font-mono text-xs text-zinc-500">{String(i + 1).padStart(2, '0')}</p>
              <h3 className="mt-2 font-display text-xl font-semibold text-zinc-950">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">{p.body}</p>
              <a href={p.link.href} className="mt-3 inline-block text-sm font-medium text-blue-700 underline-offset-4 hover:underline">
                {p.link.label} →
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
