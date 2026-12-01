import { interpolate, useCurrentFrame } from 'remotion';
import { clamp, easeOut } from '../lib/timing';
import { colors, fonts } from '../lib/theme';

// The app's logo: Lucide "BookOpen" (v0.487, ISC licence) and the EdTech wordmark.
const PATHS = [
  'M12 7v14',
  'M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z',
];

/** The book icon draws itself in from `at`, then fills with a soft glow. */
export const LogoMark: React.FC<{ size: number; at?: number }> = ({ size, at = 0 }) => {
  const frame = useCurrentFrame();
  const draw = interpolate(frame, [at, at + 40], [1, 0], { ...clamp, easing: easeOut });
  const fill = interpolate(frame, [at + 30, at + 55], [0, 1], { ...clamp, easing: easeOut });
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      style={{ overflow: 'visible', filter: `drop-shadow(0 0 ${18 * fill}px rgba(96,165,250,0.75))` }}
    >
      <path d={PATHS[1]} fill={colors.accent} fillOpacity={0.35 * fill} />
      {PATHS.map((d) => (
        <path
          key={d}
          d={d}
          pathLength={1}
          stroke={colors.accentBright}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={1}
          strokeDashoffset={draw}
        />
      ))}
    </svg>
  );
};

/** "EdTech" set letter by letter, each rising out of a soft blur. */
export const Wordmark: React.FC<{ size: number; at?: number; stagger?: number }> = ({ size, at = 0, stagger = 3 }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ fontFamily: fonts.serif, fontWeight: 600, fontSize: size, color: colors.text, letterSpacing: '-0.02em', lineHeight: 1 }}>
      {'EdTech'.split('').map((ch, i) => {
        const s = at + i * stagger;
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              opacity: interpolate(frame, [s, s + 18], [0, 1], { ...clamp, easing: easeOut }),
              translate: interpolate(frame, [s, s + 24], ['0px 40px', '0px 0px'], { ...clamp, easing: easeOut }),
              filter: `blur(${interpolate(frame, [s, s + 20], [12, 0], clamp)}px)`,
            }}
          >
            {ch}
          </span>
        );
      })}
    </div>
  );
};
