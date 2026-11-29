import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { SectionHeader } from '../parts';

const AUDIENCES = [
  {
    who: 'Learners',
    lead: 'Pick a course, work through it lesson by lesson, and pick up where you stopped.',
    points: [
      'Search the catalogue and filter by level',
      'See the full curriculum before you enrol',
      'Video, audio and document lessons in one player',
      'Progress saved per lesson, across devices',
    ],
    cta: { to: '/courses', label: 'Browse the catalogue' },
  },
  {
    who: 'Teachers',
    lead: 'Turn what you know into a structured course without wrestling a content system.',
    points: [
      'Apply to teach; an admin reviews every application',
      'Build sections and lessons from YouTube, video or document links',
      'Publish when there is at least one lesson; unpublish any time',
      'See enrolments for each of your courses',
    ],
    cta: { to: '/student/teach', label: 'Apply to teach' },
  },
  {
    who: 'Schools & companies',
    lead: 'A private academy inside the same platform, separate from the public catalogue.',
    points: [
      'Courses and enrolments visible only to your members',
      'Owner, admin, teacher and learner roles',
      'People keep one account across several organisations',
      'Membership is checked by the server on every request',
    ],
    cta: { href: '#organisations', label: 'How organisations work' },
  },
] as const;

export function Audiences() {
  return (
    <section aria-labelledby="product" className="border-b border-zinc-200">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <SectionHeader
          id="product"
          index="01"
          label="Who it’s for"
          title="One platform, three ways in."
          intro="Everything listed here works today. Things that are still planned live on the roadmap below, clearly marked."
        />
        <div className="mt-14 grid gap-12 md:grid-cols-3 md:gap-0 md:divide-x md:divide-zinc-200">
          {AUDIENCES.map((a, i) => (
            <article key={a.who} className={`md:px-8 ${i === 0 ? 'md:pl-0' : ''} ${i === AUDIENCES.length - 1 ? 'md:pr-0' : ''}`}>
              <h3 className="font-display text-2xl font-semibold text-zinc-950">{a.who}</h3>
              <p className="mt-3 text-zinc-600">{a.lead}</p>
              <ul className="mt-6 space-y-3 text-sm text-zinc-800">
                {a.points.map((p) => (
                  <li key={p} className="flex gap-3">
                    <Check className="mt-0.5 h-4 w-4 flex-none text-emerald-600" aria-hidden="true" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
              {'to' in a.cta ? (
                <Link to={a.cta.to} className="mt-7 inline-block text-sm font-medium text-blue-700 underline-offset-4 hover:underline">
                  {a.cta.label} →
                </Link>
              ) : (
                <a href={a.cta.href} className="mt-7 inline-block text-sm font-medium text-blue-700 underline-offset-4 hover:underline">
                  {a.cta.label} →
                </a>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
