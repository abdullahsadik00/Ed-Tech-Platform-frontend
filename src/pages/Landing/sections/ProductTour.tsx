import { useRef, useState, type KeyboardEvent } from 'react';
import { Screenshot, SectionHeader } from '../parts';
import { shots } from '../images';

const TABS = [
  {
    id: 'catalog',
    label: 'Catalogue',
    route: '/courses',
    shot: shots.catalog,
    alt: 'Course catalogue with a search box, a level filter and course cards showing level, price and length.',
    caption: 'Search and filter published courses. Each card shows the level, length, enrolments and price.',
  },
  {
    id: 'course',
    label: 'Course page',
    route: '/courses/6',
    shot: shots.courseDetail,
    alt: 'Course page with title, level, length, instructor, an enrol button and the curriculum by section.',
    caption: 'Everything you need to decide before enrolling: what it covers, how long it takes, and the full curriculum.',
  },
  {
    id: 'player',
    label: 'Player',
    route: '/learn/6',
    shot: shots.player,
    alt: 'Course player with the curriculum sidebar, progress bar and the current lesson.',
    caption: 'Lessons in order, completed ones ticked, overall progress at the top of the sidebar.',
  },
  {
    id: 'builder',
    label: 'Course builder',
    route: '/teacher/courses/6/edit',
    shot: shots.courseEditor,
    alt: 'Instructor course builder listing sections and their lessons with durations, and buttons to add lessons and sections.',
    caption: 'Teachers add sections and lessons, see the structure at a glance, and publish when it is ready.',
  },
  {
    id: 'dashboard',
    label: 'Dashboard',
    route: '/student',
    shot: shots.dashboard,
    alt: 'Learner dashboard showing enrolled, in-progress and completed counts and courses to continue.',
    caption: 'Learners see what they are enrolled in and where to continue; teachers get their own dashboard.',
  },
] as const;

export function ProductTour() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  // WAI-ARIA tabs: arrow keys move between tabs, Home/End jump to the ends.
  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
    const last = TABS.length - 1;
    const next =
      e.key === 'ArrowRight' ? (active === last ? 0 : active + 1)
      : e.key === 'ArrowLeft' ? (active === 0 ? last : active - 1)
      : e.key === 'Home' ? 0
      : e.key === 'End' ? last
      : null;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  }

  const tab = TABS[active];
  return (
    <section aria-labelledby="tour" className="border-b border-zinc-200">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <SectionHeader
          id="tour"
          index="03"
          label="Product tour"
          title="The real screens, not mock-ups."
          intro="These are screenshots of the app running on its demo data. Sign in with a demo account to click around yourself."
        />
        <div className="mt-10">
          <div role="tablist" aria-label="Product screens" className="flex gap-1 overflow-x-auto border-b border-zinc-200 no-visible-scrollbar">
            {TABS.map((t, i) => (
              <button
                key={t.id}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                role="tab"
                id={`tour-tab-${t.id}`}
                aria-selected={i === active}
                aria-controls={`tour-panel-${t.id}`}
                tabIndex={i === active ? 0 : -1}
                onClick={() => setActive(i)}
                onKeyDown={onKeyDown}
                className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                  i === active ? 'border-zinc-900 text-zinc-950' : 'border-transparent text-zinc-500 hover:text-zinc-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div role="tabpanel" id={`tour-panel-${tab.id}`} aria-labelledby={`tour-tab-${tab.id}`} tabIndex={0} className="mt-8 focus:outline-none">
            <Screenshot key={tab.id} {...tab.shot} route={tab.route} alt={tab.alt} sizes="(min-width: 1152px) 1104px, 100vw" />
            <p className="mt-3 max-w-2xl text-sm text-zinc-600">{tab.caption}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
