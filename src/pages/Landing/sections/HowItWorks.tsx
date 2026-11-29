import { SectionHeader } from '../parts';

// Styled after the product's own curriculum list: numbered steps on a rule.
const TRACKS = [
  {
    name: 'Learning',
    steps: [
      { title: 'Find a course', body: 'Search the catalogue or filter by level. Each course page shows the curriculum, lesson lengths and who teaches it.' },
      { title: 'Enrol for free', body: 'One click with an account. Lessons open to enrolled learners; lessons marked as previews are open to everyone.' },
      { title: 'Work through it in order', body: 'The player lists sections and lessons in the order the teacher set. Mark a lesson complete when you finish it.' },
      { title: 'Come back to it', body: 'Your dashboard shows every course in progress and how far through each one you are.' },
    ],
  },
  {
    name: 'Teaching',
    steps: [
      { title: 'Apply to teach', body: 'Tell us what you want to teach. A platform admin reviews the application, and once approved the instructor tools unlock.' },
      { title: 'Build the curriculum', body: 'Create a course, add sections, and add lessons from YouTube or other video links, audio, or documents.' },
      { title: 'Publish', body: 'A course needs at least one lesson before it can go live. You can unpublish it again whenever you need to.' },
    ],
  },
];

export function HowItWorks() {
  return (
    <section aria-labelledby="how-it-works" className="border-b border-zinc-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <SectionHeader id="how-it-works" index="02" label="How it works" title="Laid out like a syllabus, because that’s what a course is." />
        <div className="mt-14 grid gap-14 lg:grid-cols-2 lg:gap-20">
          {TRACKS.map((track) => (
            <div key={track.name}>
              <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-zinc-500">{track.name}</h3>
              <ol className="mt-6 border-l border-zinc-200">
                {track.steps.map((s, i) => (
                  <li key={s.title} className="relative pb-8 pl-8 last:pb-0">
                    <span
                      className="absolute -left-[13px] top-0 flex h-[26px] w-[26px] items-center justify-center rounded-full border border-zinc-300 bg-white font-mono text-[11px] text-zinc-600"
                      aria-hidden="true"
                    >
                      {i + 1}
                    </span>
                    <h4 className="font-medium text-zinc-950">{s.title}</h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">{s.body}</p>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
