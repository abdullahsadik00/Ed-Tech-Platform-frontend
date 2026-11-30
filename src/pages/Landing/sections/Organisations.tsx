import { Screenshot, SectionHeader } from '../parts';
import { shots } from '../images';

const FACTS = [
  { term: 'Private catalogue', desc: 'Courses created inside an organisation are only listed, opened and enrolled in by its members. They never appear in the public catalogue.' },
  { term: 'Roles that fit a school or team', desc: 'Owners and admins manage members and every course; teachers build courses; learners take them. Only owners can hand out owner or admin rights.' },
  { term: 'One account, several organisations', desc: 'A teacher at two schools, or an employee who also learns on the marketplace, switches context from the header.' },
  { term: 'Isolation checked on the server', desc: 'Every request carrying an organisation is matched to an active membership. Removing a member cuts access on their next request.' },
];

export function Organisations() {
  return (
    <section aria-labelledby="organisations" className="border-b border-zinc-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-14 px-4 py-20 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16 lg:py-24">
        <div>
          <SectionHeader
            id="organisations"
            index="04"
            label="For schools and companies"
            title="A private academy without running a second system."
          />
          <dl className="mt-10 space-y-7">
            {FACTS.map((f) => (
              <div key={f.term}>
                <dt className="font-medium text-zinc-950">{f.term}</dt>
                <dd className="mt-1.5 text-sm leading-relaxed text-zinc-600">{f.desc}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 border-l-2 border-zinc-300 pl-4 text-sm text-zinc-600">
            Today a platform administrator creates each organisation and names its owner, who then adds people by email.
            Invite people by email to join. Cohorts and seat licences are on the roadmap.
          </p>
        </div>
        <div className="space-y-8 lg:pt-6">
          <Screenshot
            {...shots.orgSwitcher}
            route="/student"
            alt="The organisation switcher open in the dashboard header, listing Marketplace, Northside High School and Acme Corp Learning with the user's role in each."
            sizes="(min-width: 1024px) 50vw, 100vw"
          />
          <Screenshot
            {...shots.orgCatalog}
            route="/courses (inside Northside High School)"
            alt="The course catalogue inside an organisation, showing only that school's private course, Year 10 Computing: Programming Basics."
            sizes="(min-width: 1024px) 50vw, 100vw"
          />
        </div>
      </div>
    </section>
  );
}
