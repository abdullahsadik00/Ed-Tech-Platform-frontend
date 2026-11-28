import type { ContentType } from '@/types/course';

/**
 * How a lesson's media should be rendered. Every variant carries a URL that has
 * been re-built or checked here, never the raw string from the API (SEC-01).
 */
export type LessonMedia =
  | { kind: 'youtube'; embedUrl: string }
  | { kind: 'video'; src: string }
  | { kind: 'audio'; src: string }
  | { kind: 'link'; href: string }
  | { kind: 'locked' }
  | { kind: 'invalid' };

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);
const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/** Parses an absolute https URL, or returns null for anything else (javascript:, data:, http:, relative…). */
export function parseHttpsUrl(value: string | null | undefined): URL | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

/** Extracts the 11-character video id from a YouTube URL, or null if it isn't one. */
export function youTubeVideoId(url: URL): string | null {
  const host = url.hostname.toLowerCase();
  let id: string | null = null;
  if (host === 'youtu.be') {
    id = url.pathname.slice(1).split('/')[0] ?? null;
  } else if (YOUTUBE_HOSTS.has(host)) {
    if (url.pathname === '/watch') {
      id = url.searchParams.get('v');
    } else {
      const match = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/]+)/);
      id = match?.[1] ?? null;
    }
  }
  return id && YOUTUBE_ID.test(id) ? id : null;
}

/**
 * Decides how to render a lesson. `content` is null when the API withholds it
 * because the viewer isn't entitled to the lesson (SEC-02).
 */
export function resolveLessonMedia(content: string | null | undefined, type: ContentType): LessonMedia {
  if (content === null) return { kind: 'locked' };
  const url = parseHttpsUrl(content);
  if (!url) return { kind: 'invalid' };

  if (type === 'VIDEO') {
    const id = youTubeVideoId(url);
    if (id) return { kind: 'youtube', embedUrl: `https://www.youtube-nocookie.com/embed/${id}` };
    return { kind: 'video', src: url.href };
  }
  if (type === 'AUDIO') return { kind: 'audio', src: url.href };
  // DOCUMENT, PRESENTATION, INTERACTIVE: opened in a new tab rather than embedded.
  return { kind: 'link', href: url.href };
}
