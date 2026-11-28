import { describe, expect, it } from 'vitest';
import { parseHttpsUrl, resolveLessonMedia, youTubeVideoId } from './media';

const ID = 'dQw4w9WgXcQ';
const EMBED = `https://www.youtube-nocookie.com/embed/${ID}`;

describe('resolveLessonMedia: unsafe input never reaches the DOM (SEC-01)', () => {
  it.each([
    "javascript:parent.document.body.setAttribute('x',1)//youtube.com",
    'JAVASCRIPT:alert(1)//youtu.be/' + ID,
    ' javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
    'http://www.youtube.com/watch?v=' + ID,
    '//www.youtube.com/watch?v=' + ID,
    '/relative/path.mp4',
    'not a url',
    '',
  ])('treats %j as invalid', (content) => {
    expect(resolveLessonMedia(content, 'VIDEO')).toEqual({ kind: 'invalid' });
  });

  it('does not treat lookalike hosts as YouTube', () => {
    for (const url of [
      `https://evil.example/?u=youtube.com/watch?v=${ID}`,
      `https://youtube.com.evil.example/watch?v=${ID}`,
      `https://notyoutube.com/watch?v=${ID}`,
    ]) {
      expect(resolveLessonMedia(url, 'VIDEO')).toEqual({ kind: 'video', src: new URL(url).href });
    }
  });

  it('rejects malformed YouTube ids instead of embedding them', () => {
    expect(youTubeVideoId(new URL('https://www.youtube.com/watch?v=abc"onload=x'))).toBeNull();
    expect(youTubeVideoId(new URL('https://youtu.be/short'))).toBeNull();
  });
});

describe('resolveLessonMedia: supported inputs', () => {
  it.each([
    `https://www.youtube.com/watch?v=${ID}`,
    `https://youtube.com/watch?v=${ID}&t=42s`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://youtu.be/${ID}`,
    `https://youtu.be/${ID}?si=abc`,
    `https://www.youtube.com/embed/${ID}`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
  ])('embeds YouTube URL %s via youtube-nocookie with a rebuilt URL', (content) => {
    expect(resolveLessonMedia(content, 'VIDEO')).toEqual({ kind: 'youtube', embedUrl: EMBED });
  });

  it('plays other https videos natively', () => {
    expect(resolveLessonMedia('https://cdn.example.com/a.mp4', 'VIDEO')).toEqual({ kind: 'video', src: 'https://cdn.example.com/a.mp4' });
  });

  it('renders audio with an audio element', () => {
    expect(resolveLessonMedia('https://cdn.example.com/a.mp3', 'AUDIO')).toEqual({ kind: 'audio', src: 'https://cdn.example.com/a.mp3' });
  });

  it.each(['DOCUMENT', 'PRESENTATION', 'INTERACTIVE'] as const)('links %s lessons instead of playing them (BUG-02)', (type) => {
    expect(resolveLessonMedia('https://example.com/notes.pdf', type)).toEqual({ kind: 'link', href: 'https://example.com/notes.pdf' });
  });

  it('a YouTube link on a document lesson is a link, not an embed', () => {
    expect(resolveLessonMedia(`https://youtu.be/${ID}`, 'DOCUMENT').kind).toBe('link');
  });

  it('reports locked when the API withholds content (SEC-02)', () => {
    expect(resolveLessonMedia(null, 'VIDEO')).toEqual({ kind: 'locked' });
  });
});

describe('parseHttpsUrl', () => {
  it('trims and accepts https only', () => {
    expect(parseHttpsUrl('  https://example.com/x ')?.href).toBe('https://example.com/x');
    expect(parseHttpsUrl('http://example.com')).toBeNull();
    expect(parseHttpsUrl(undefined)).toBeNull();
  });
});
