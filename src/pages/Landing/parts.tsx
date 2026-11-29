import type { ReactNode } from 'react';

/** Responsive screenshot of the real product, framed with the route it shows. */
export function Screenshot({
  src,
  srcSmall,
  width,
  height,
  alt,
  route,
  eager = false,
  sizes = '(min-width: 1024px) 60vw, 100vw',
  className = '',
}: {
  src: string;
  srcSmall: string;
  width: number;
  height: number;
  alt: string;
  route: string;
  eager?: boolean;
  sizes?: string;
  className?: string;
}) {
  return (
    <figure className={`overflow-hidden rounded-lg border border-zinc-300/80 bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_-12px_rgba(0,0,0,0.18)] ${className}`}>
      <div className="flex items-center gap-2 border-b border-zinc-200 bg-zinc-50 px-3 py-1.5">
        <span className="font-mono text-[11px] text-zinc-500" aria-hidden="true">
          {route}
        </span>
      </div>
      <img
        src={src}
        srcSet={`${srcSmall} 800w, ${src} 1600w`}
        sizes={sizes}
        width={width}
        height={height}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        {...(eager ? { fetchPriority: 'high' as const } : {})}
        className="block h-auto w-full"
      />
    </figure>
  );
}

/** Section opener in the style of a syllabus: number, label, then the heading. */
export function SectionHeader({
  index,
  label,
  title,
  intro,
  id,
  tone = 'light',
}: {
  index: string;
  label: string;
  title: ReactNode;
  intro?: ReactNode;
  id: string;
  tone?: 'light' | 'dark';
}) {
  const muted = tone === 'dark' ? 'text-zinc-400' : 'text-zinc-500';
  return (
    <header className="max-w-2xl">
      <p className={`flex items-center gap-3 font-mono text-xs uppercase tracking-[0.14em] ${muted}`}>
        <span>{index}</span>
        <span className={`h-px w-8 ${tone === 'dark' ? 'bg-zinc-700' : 'bg-zinc-300'}`} aria-hidden="true" />
        <span>{label}</span>
      </p>
      <h2 id={id} className="mt-4 font-display text-3xl font-semibold leading-[1.15] tracking-tight sm:text-4xl">
        {title}
      </h2>
      {intro && <p className={`mt-4 text-base leading-relaxed sm:text-lg ${tone === 'dark' ? 'text-zinc-300' : 'text-zinc-600'}`}>{intro}</p>}
    </header>
  );
}

/** Small status marker shared by the roadmap and feature lists. */
export function Available() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800 ring-1 ring-emerald-600/20">
      Available
    </span>
  );
}

export function Planned() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-zinc-400 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
      Planned
    </span>
  );
}
