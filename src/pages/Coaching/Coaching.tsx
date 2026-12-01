import '@fontsource-variable/source-serif-4/wght.css';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Check, Clock, MessageCircle, PlayCircle } from 'lucide-react';
import { pilotAction } from '@/config/site';
import { Screenshot } from '@/pages/Landing/parts';
import { AccountActions } from '@/pages/Landing/sections/Nav';
import { Footer } from '@/pages/Landing/sections/Closing';
import { coachingShots, walkthrough } from './images';

// Landing page for coaching-centre owners (office-hours memo, docs/memos). Every claim
// describes something that works today; what doesn't exist yet is listed as "not yet".

function PilotButton({ className = '' }: { className?: string }) {
  const action = pilotAction();
  const cls = `inline-flex items-center gap-2 rounded-md bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 ${className}`;
  return action.external ? (
    <a href={action.href} className={cls} target="_blank" rel="noopener noreferrer">
      <MessageCircle className="h-4 w-4" aria-hidden="true" /> {action.label}
    </a>
  ) : (
    <Link to={action.href} className={cls}>
      {action.label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );
}

const steps = [
  {
    n: '1',
    title: 'Set up your centre once',
    body: 'Your centre gets its own private space. Invite your teachers and students by email; only people you invite can see your batches.',
    shot: coachingShots.members,
    alt: 'The Members page of a coaching centre, listing teachers and students with their roles',
    route: '/teacher/members',
  },
  {
    n: '2',
    title: 'Teachers publish each batch',
    body: 'One course per batch, organised week by week. Add video or notes links, mark a lesson as a free preview, reorder anytime.',
    shot: coachingShots.editor,
    alt: 'The course editor for "Class 10 Maths: Batch A", with weekly sections and lessons',
    route: '/teacher/courses/…/edit',
  },
  {
    n: '3',
    title: 'Students learn on their phone',
    body: 'Students sign in from any browser, open the batch and go lesson by lesson. Finishing a lesson records it for you; no app to install.',
    shot: coachingShots.student,
    alt: 'A student’s view of the batch, with lessons ticked off as they are finished',
    route: '/learn/…',
  },
  {
    n: '4',
    title: 'See who’s keeping up',
    body: 'One table per batch: every student, their progress and which lessons they finished. Spot who’s falling behind before the test, not after.',
    shot: coachingShots.learners,
    alt: 'The Learners table: each student with a progress bar and a tick for each finished lesson',
    route: '/teacher/courses/…/learners',
  },
];

const today = [
  'A private space for your centre: only people you invite',
  'As many batches as you need, organised week by week',
  'Video links, notes and free-preview lessons',
  'Per-student progress and finished lessons, for owners and teachers',
  'Email invitations, and roles for owners, admins, teachers and students',
  'Students can download or delete their data',
];

const notYet = ['Fee collection', 'Attendance', 'Parent accounts', 'A mobile app', 'Hindi and regional languages'];

const faqs = [
  {
    q: 'What does the pilot cost?',
    a: 'Nothing for 4 weeks. I set up your centre, upload your first week of lessons and invite your students. After that we talk about whether it’s worth paying for.',
  },
  {
    q: 'Do my students need to install anything?',
    a: 'No. It works in the browser on any phone or laptop. Students sign in with their email.',
  },
  {
    q: 'Who can see my students’ progress?',
    a: 'Only your centre’s owners, admins and the batch’s teacher. Other centres and the public can’t see your batches or your students.',
  },
  {
    q: 'What about the videos I already have on YouTube?',
    a: 'Keep them there. Paste the YouTube link into a lesson and it plays inside the batch.',
  },
];

export default function Coaching() {
  return (
    <div className="min-h-screen bg-[#fbfaf7] text-zinc-900 antialiased">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-zinc-900 focus:px-3 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-[#fbfaf7]/95 backdrop-blur-sm">
        <nav aria-label="Main" className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 font-semibold text-zinc-950">
            <BookOpen className="h-5 w-5 text-blue-700" aria-hidden="true" />
            EdTech
          </Link>
          <span className="hidden text-sm text-zinc-500 sm:inline">for coaching centres</span>
          <div className="ml-auto">
            <AccountActions compact />
          </div>
        </nav>
      </header>

      <main id="main" tabIndex={-1} className="focus:outline-none">
        <section className="mx-auto max-w-6xl px-4 pb-14 pt-12 sm:px-6 sm:pt-16">
          <p className="text-sm font-medium uppercase tracking-wide text-blue-700">For coaching and tuition centres</p>
          <h1 className="mt-3 max-w-3xl font-['Source_Serif_4_Variable',serif] text-4xl font-semibold leading-tight tracking-tight text-zinc-950 sm:text-5xl">
            Stop chasing students on WhatsApp. See who watched every lesson.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-zinc-600">
            Put each batch’s lessons in one private place for your centre. Students work through them on their phone, and
            you and your teachers see who finished what, without asking one by one.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <PilotButton />
            <a href="#walkthrough" className="inline-flex items-center gap-2 rounded-md border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-900 hover:border-zinc-400">
              <PlayCircle className="h-4 w-4" aria-hidden="true" /> Watch the 90-second overview
            </a>
          </div>
          <p className="mt-3 text-sm text-zinc-500">Free 4-week pilot. I set it up for you; you bring one batch.</p>
        </section>

        <section aria-labelledby="familiar" className="border-y border-zinc-200 bg-white">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1fr_2fr]">
            <h2 id="familiar" className="font-['Source_Serif_4_Variable',serif] text-2xl font-semibold">Sound familiar?</h2>
            <ul className="grid gap-4 text-zinc-700 sm:grid-cols-3">
              <li className="rounded-lg border border-zinc-200 p-4">Lesson links get buried under 200 messages in the batch group.</li>
              <li className="rounded-lg border border-zinc-200 p-4">“Did everyone watch it?” means asking students one by one.</li>
              <li className="rounded-lg border border-zinc-200 p-4">When a parent asks how their child is doing, the honest answer is “I’m not sure”.</li>
            </ul>
          </div>
        </section>

        <section aria-labelledby="how" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 id="how" className="font-['Source_Serif_4_Variable',serif] text-3xl font-semibold">How it works</h2>
          <ol className="mt-10 space-y-16">
            {steps.map((s, i) => (
              <li key={s.n} className={`grid items-center gap-8 lg:grid-cols-[2fr_3fr] ${i % 2 ? 'lg:[&>*:first-child]:order-2' : ''}`}>
                <div>
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-blue-700 text-sm font-semibold text-white" aria-hidden="true">
                    {s.n}
                  </span>
                  <h3 className="mt-3 text-xl font-semibold text-zinc-950">{s.title}</h3>
                  <p className="mt-2 text-zinc-600">{s.body}</p>
                </div>
                <Screenshot {...s.shot} alt={s.alt} route={s.route} sizes="(min-width: 1024px) 55vw, 100vw" />
              </li>
            ))}
          </ol>
        </section>

        <section id="walkthrough" aria-labelledby="walkthrough-heading" className="scroll-mt-20 bg-zinc-900 text-white">
          <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
            <h2 id="walkthrough-heading" className="font-['Source_Serif_4_Variable',serif] text-3xl font-semibold">See it in 90 seconds</h2>
            <p className="mt-2 text-zinc-300">The problem, the product and how it’s built, shown on a demo centre, “Sharma Classes”. The video has music but no narration.</p>
            <video
              className="mt-6 w-full rounded-lg border border-zinc-700 bg-black"
              controls
              preload="none"
              playsInline
              poster={walkthrough.poster}
              width={1920}
              height={1080}
            >
              <source src={walkthrough.video} type="video/mp4" />
              Your browser can’t play this video. <a href={walkthrough.video}>Download it</a> instead.
            </video>
            <details className="mt-4 text-sm text-zinc-300">
              <summary className="cursor-pointer text-zinc-200">Read what the video shows instead</summary>
              <ol className="mt-3 list-decimal space-y-1 pl-5">
                <li>Today: lesson links get buried in a busy batch group, nobody knows who watched, and parents get a guess.</li>
                <li>The owner’s dashboard for the demo centre: 2 batches, 20 enrolments.</li>
                <li>A private space: the Members page, where the owner invites teachers and students by email and gives each a role.</li>
                <li>Each batch is organised week by week, with lessons that can be reordered.</li>
                <li>A student works through the batch lesson by lesson; each finished lesson is recorded.</li>
                <li>The Learners table shows each student’s progress and which lessons they finished; 4 of 12 are below 40%.</li>
                <li>How it’s built: a React web app on Vercel, an Express API with cookie sessions, rate limits, tenant checks and an audit log, and PostgreSQL through Prisma, with each centre’s data kept separate in two layers.</li>
                <li>The invitation: start a free 4-week pilot.</li>
              </ol>
            </details>
          </div>
        </section>

        <section aria-labelledby="included" className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-2">
          <div>
            <h2 id="included" className="font-['Source_Serif_4_Variable',serif] text-2xl font-semibold">Included today</h2>
            <ul className="mt-4 space-y-2">
              {today.map((t) => (
                <li key={t} className="flex gap-2 text-zinc-700">
                  <Check className="mt-0.5 h-4 w-4 flex-none text-emerald-600" aria-hidden="true" /> {t}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-['Source_Serif_4_Variable',serif] text-2xl font-semibold">Not yet</h2>
            <ul className="mt-4 space-y-2">
              {notYet.map((t) => (
                <li key={t} className="flex gap-2 text-zinc-600">
                  <Clock className="mt-0.5 h-4 w-4 flex-none text-zinc-400" aria-hidden="true" /> {t}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-zinc-500">Need one of these? Tell me during the pilot; the most-requested comes first.</p>
          </div>
        </section>

        <section aria-labelledby="faq" className="border-t border-zinc-200 bg-white">
          <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
            <h2 id="faq" className="font-['Source_Serif_4_Variable',serif] text-2xl font-semibold">Questions owners ask</h2>
            <dl className="mt-6 divide-y divide-zinc-200">
              {faqs.map((f) => (
                <div key={f.q} className="py-4">
                  <dt className="font-medium text-zinc-950">{f.q}</dt>
                  <dd className="mt-1 text-zinc-600">{f.a}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section aria-labelledby="pilot" className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
          <h2 id="pilot" className="font-['Source_Serif_4_Variable',serif] text-3xl font-semibold">Try it with one batch, free for 4 weeks</h2>
          <p className="mx-auto mt-3 max-w-xl text-zinc-600">
            I set up your centre, upload your first week of lessons and invite your students. Every week you get a short
            summary of who’s keeping up.
          </p>
          <PilotButton className="mt-6" />
        </section>
      </main>
      <Footer />
    </div>
  );
}
