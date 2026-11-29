import { Check, CircleDashed } from 'lucide-react';
import { repoLinks } from '@/config/site';
import { SectionHeader } from '../parts';

// Kept in step with docs/ENTERPRISE_ROADMAP.md and PROJECT_STATUS.md.
const AVAILABLE = [
  'Course catalogue with search and level filter',
  'Course pages with the full curriculum',
  'Free enrolment and a lesson-by-lesson player',
  'Per-lesson progress and learner dashboards',
  'Course builder: sections, video and document lessons',
  'Instructor applications reviewed by admins',
  'Organisations with private catalogues and roles',
  'Email invitations to join an organisation',
  'Email verification, password reset and secure sessions',
];

const PLANNED = [
  { item: 'Paid courses and checkout', note: 'Course prices exist; checkout does not yet.' },
  { item: 'Quizzes and assignments', note: 'Graded by the platform, with attempt limits.' },
  { item: 'Certificates of completion', note: 'With a public verification link.' },
  { item: 'Editing lessons after creation', note: 'Today lessons are added or removed, not edited in place.' },
  { item: 'Cohorts and seat licences', note: 'For schools and corporate training.' },
  { item: 'Parent and guardian accounts', note: 'With consent and read-only progress.' },
  { item: 'In-app notifications', note: 'Enrolment, new lessons and reminders.' },
  { item: 'Instructor analytics', note: 'Completion funnels and drop-off per lesson.' },
  { item: 'Single sign-on for organisations', note: 'SAML / OIDC.' },
  { item: 'Uploading media directly', note: 'Lessons currently link to hosted video and documents.' },
];

export function Roadmap() {
  return (
    <section aria-labelledby="roadmap" className="border-b border-zinc-200">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <SectionHeader
          id="roadmap"
          index="07"
          label="Roadmap"
          title="What works today, and what’s next."
          intro="We would rather under-promise. Anything in the right-hand column is planned, not built, and the order can change."
        />
        <div className="mt-14 grid gap-14 lg:grid-cols-2 lg:gap-20">
          <div>
            <h3 className="flex items-center gap-2 font-medium text-zinc-950">
              <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" /> Available now
            </h3>
            <ul className="mt-5 divide-y divide-zinc-200 border-y border-zinc-200">
              {AVAILABLE.map((a) => (
                <li key={a} className="flex gap-3 py-3 text-sm text-zinc-800">
                  <Check className="mt-0.5 h-4 w-4 flex-none text-emerald-600" aria-hidden="true" />
                  {a}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="flex items-center gap-2 font-medium text-zinc-950">
              <span className="h-2 w-2 rounded-full border border-dashed border-zinc-500" aria-hidden="true" /> Planned
            </h3>
            <ul className="mt-5 divide-y divide-zinc-200 border-y border-zinc-200">
              {PLANNED.map((p) => (
                <li key={p.item} className="flex gap-3 py-3 text-sm">
                  <CircleDashed className="mt-0.5 h-4 w-4 flex-none text-zinc-400" aria-hidden="true" />
                  <span>
                    <span className="text-zinc-800">{p.item}</span>
                    <span className="sr-only"> (planned)</span>
                    <span className="block text-zinc-500">{p.note}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-sm text-zinc-600">
              Want something sooner?{' '}
              <a href={repoLinks('frontend').newFeature} className="font-medium text-blue-700 underline-offset-4 hover:underline">Ask for it</a>{' '}
              or{' '}
              <a href={repoLinks('frontend').file('docs/ENTERPRISE_ROADMAP.md')} className="font-medium text-blue-700 underline-offset-4 hover:underline">read the full roadmap</a>.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
