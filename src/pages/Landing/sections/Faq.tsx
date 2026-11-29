import type { ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { maintainerUrl, repoLinks } from '@/config/site';
import { SectionHeader } from '../parts';

const fe = repoLinks('frontend');

const FAQS: { q: string; a: ReactNode }[] = [
  {
    q: 'Is it free?',
    a: 'Joining courses is free today; paid courses aren’t available yet because checkout is still on the roadmap. The software itself is developed in the open on GitHub.',
  },
  {
    q: 'How do I start teaching?',
    a: (
      <>
        Create an account and open <em>Teach on EdTech</em> from your dashboard. Tell us what you’d like to teach; a platform
        admin reviews each application. Once approved, the course builder appears in your dashboard.
      </>
    ),
  },
  {
    q: 'What can a lesson contain?',
    a: 'A YouTube video or any video on an https link, an audio file, or a document link (PDF, slides, an article). Uploading files directly isn’t supported yet.',
  },
  {
    q: 'How do organisations work?',
    a: 'A platform admin creates the organisation and names an owner. The owner adds people who already have an account and gives them a role: admin, teacher or learner. Courses created inside the organisation are visible only to its members, and people switch between the marketplace and their organisations from the header.',
  },
  {
    q: 'How is my account protected?',
    a: (
      <>
        Sessions are kept in httpOnly cookies and renewed automatically; logging out ends the session on the server. Passwords
        need at least 10 characters and are checked against known breaches, and sign-in attempts are rate-limited. The{' '}
        <a className="text-blue-700 underline underline-offset-4" href={fe.file('docs/audit/SECURITY_AUDIT.md')}>security notes</a> are public.
      </>
    ),
  },
  {
    q: 'Can I run it myself?',
    a: (
      <>
        Yes. It’s a React app and a Node.js API backed by PostgreSQL. The{' '}
        <a className="text-blue-700 underline underline-offset-4" href={fe.file('docs/SETUP.md')}>setup guide</a> walks through running both
        locally. The project hasn’t published a licence yet, so check the repositories before reusing the code.
      </>
    ),
  },
  {
    q: 'Is there a mobile app?',
    a: 'No. The web app works on phones, tablets and desktops.',
  },
  {
    q: 'I found a security problem. Where do I report it?',
    a: (
      <>
        Please don’t open a public issue. Contact the maintainer privately through{' '}
        <a className="text-blue-700 underline underline-offset-4" href={maintainerUrl}>their GitHub profile</a> with the details.
      </>
    ),
  },
];

export function Faq() {
  return (
    <section aria-labelledby="faq" className="border-b border-zinc-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:py-24">
        <SectionHeader id="faq" index="08" label="FAQ" title="Questions people actually ask." />
        <div className="divide-y divide-zinc-200 border-y border-zinc-200">
          {FAQS.map((f) => (
            <details key={f.q} className="group py-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-4 font-medium text-zinc-950 [&::-webkit-details-marker]:hidden">
                {f.q}
                <Plus className="h-4 w-4 flex-none text-zinc-500 transition-transform group-open:rotate-45 motion-reduce:transition-none" aria-hidden="true" />
              </summary>
              <div className="pb-5 pr-10 text-sm leading-relaxed text-zinc-600">{f.a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
