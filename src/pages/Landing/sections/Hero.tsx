import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useEffectiveRole } from '@/hooks/use-effective-role';
import { homeFor } from '@/lib/redirect';
import { repoLinks } from '@/config/site';
import { Screenshot } from '../parts';
import { shots } from '../images';

export function Hero() {
  const { user, status } = useAuth();
  const role = useEffectiveRole();
  const signedIn = !!user && status !== 'anonymous';

  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden border-b border-zinc-200">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-14 lg:pb-24 lg:pt-20">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-zinc-500">Open-source course platform</p>
          <h1
            id="hero-title"
            className="mt-5 font-display text-[2.6rem] font-semibold leading-[1.05] tracking-tight text-zinc-950 sm:text-5xl lg:text-[3.6rem]"
          >
            Learn, teach and run courses on a platform you can see inside.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-zinc-600">
            Learners work through video and document lessons and keep their place. Approved teachers build and publish
            courses. Schools and companies get a private catalogue for their own people. All of it is open source.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {signedIn ? (
              <Link to={homeFor(role)} className="inline-flex items-center gap-2 rounded-md bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800">
                Go to your dashboard <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <Link to="/signup" className="inline-flex items-center gap-2 rounded-md bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800">
                Create a free account <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
            <Link to="/courses" className="rounded-md border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-900 hover:border-zinc-400">
              Browse courses
            </Link>
          </div>
          {!signedIn && (
            <p className="mt-5 text-sm text-zinc-500">
              Just looking? <Link to="/login" className="font-medium text-blue-700 underline-offset-4 hover:underline">Sign in with a demo learner or teacher account</Link>.
            </p>
          )}
          <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-zinc-200 pt-6 text-sm">
            <div>
              <dt className="text-zinc-500">Courses</dt>
              <dd className="mt-1 font-medium text-zinc-900">Free to join</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Source</dt>
              <dd className="mt-1 font-medium">
                <a href={repoLinks('frontend').root} className="text-zinc-900 underline decoration-zinc-300 underline-offset-4 hover:decoration-zinc-900">On GitHub</a>
              </dd>
            </div>
            <div>
              <dt className="text-zinc-500">Stack</dt>
              <dd className="mt-1 font-medium text-zinc-900">React · Node · Postgres</dd>
            </div>
          </dl>
        </div>
        <div className="motion-safe:animate-rise">
          <Screenshot
            {...shots.player}
            eager
            route="/learn/6"
            alt="The course player: a curriculum sidebar with sections and lessons, completed lessons ticked, 40% progress, and the current video lesson marked complete."
            sizes="(min-width: 1024px) 58vw, 100vw"
          />
          <p className="mt-3 text-sm text-zinc-500">
            The course player. Lessons follow the curriculum order, and each one you finish is saved to your progress.
          </p>
        </div>
      </div>
    </section>
  );
}
