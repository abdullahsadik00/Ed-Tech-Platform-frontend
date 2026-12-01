import type { CSSProperties } from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { clamp, easeOut } from '../lib/timing';

/**
 * Word-by-word reveal: each word rises, sharpens and fades in, staggered.
 * `at` is the local frame the first word starts; `stagger` frames between words.
 * Optionally fades the whole line out from `outAt`.
 */
export const AnimatedText: React.FC<{
  text: string;
  at?: number;
  stagger?: number;
  duration?: number;
  outAt?: number;
  style?: CSSProperties;
  accentWords?: string[];
  accentColor?: string;
}> = ({ text, at = 0, stagger = 4, duration = 22, outAt, style, accentWords = [], accentColor }) => {
  const frame = useCurrentFrame();
  const out = outAt === undefined ? 1 : interpolate(frame, [outAt, outAt + 14], [1, 0], { ...clamp, easing: easeOut });
  return (
    <div style={{ ...style, opacity: out }}>
      {text.split(' ').map((word, i) => {
        const start = at + i * stagger;
        const accent = accentWords.includes(word.replace(/[.,!?’']/g, ''));
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              whiteSpace: 'pre',
              color: accent && accentColor ? accentColor : undefined,
              opacity: interpolate(frame, [start, start + duration], [0, 1], { ...clamp, easing: easeOut }),
              translate: interpolate(frame, [start, start + duration], ['0px 28px', '0px 0px'], { ...clamp, easing: easeOut }),
              filter: `blur(${interpolate(frame, [start, start + duration], [10, 0], { ...clamp, easing: easeOut })}px)`,
            }}
          >
            {word}
            {i < text.split(' ').length - 1 ? ' ' : ''}
          </span>
        );
      })}
    </div>
  );
};

/** Small uppercase label above a heading, sliding in from the left. */
export const Eyebrow: React.FC<{ text: string; at?: number; color: string; style?: CSSProperties }> = ({ text, at = 0, color, style }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        fontFamily: 'Inter, sans-serif',
        fontSize: 22,
        fontWeight: 600,
        letterSpacing: '0.18em',
        textTransform: 'uppercase',
        color,
        opacity: interpolate(frame, [at, at + 18], [0, 1], { ...clamp, easing: easeOut }),
        translate: interpolate(frame, [at, at + 18], ['-24px 0px', '0px 0px'], { ...clamp, easing: easeOut }),
        ...style,
      }}
    >
      {text}
    </div>
  );
};
