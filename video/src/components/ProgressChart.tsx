import { interpolate, useCurrentFrame } from 'remotion';
import { clamp, easeOut } from '../lib/timing';
import { colors, fonts } from '../lib/theme';

// Real numbers from the demo centre's Class 10 Maths batch (backend scripts/demo-centre.ts):
// how many of the 12 students have finished each of the 6 lessons, as the Learners
// table's "Finished by" row shows.
export const FINISHED_BY = [10, 9, 8, 6, 4, 2];
const OF = 12;

/** "Finished by, per lesson": bars grow in, staggered, with counts. */
export const ProgressChart: React.FC<{ at: number; width?: number; barH?: number }> = ({ at, width = 520, barH = 220 }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        width,
        padding: '28px 32px 24px',
        borderRadius: 20,
        backgroundColor: 'rgba(15,23,42,0.88)',
        border: '1px solid rgba(148,163,184,0.18)',
        boxShadow: '0 30px 80px -20px rgba(0,0,0,0.7), 0 0 60px -20px rgba(29,78,216,0.5)',
        backdropFilter: 'blur(8px)',
        fontFamily: fonts.sans,
        color: colors.text,
        opacity: interpolate(frame, [at, at + 18], [0, 1], { ...clamp, easing: easeOut }),
        translate: interpolate(frame, [at, at + 24], ['0px 40px', '0px 0px'], { ...clamp, easing: easeOut }),
      }}
    >
      <div style={{ fontSize: 22, fontWeight: 600 }}>Finished by, per lesson</div>
      <div style={{ fontSize: 17, color: colors.muted, marginTop: 4 }}>Demo centre · Class 10 Maths · 12 students</div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 18, height: barH + 40, marginTop: 22 }}>
        {FINISHED_BY.map((n, i) => {
          const s = at + 14 + i * 6;
          const grow = interpolate(frame, [s, s + 26], [0, 1], { ...clamp, easing: easeOut });
          const share = n / OF;
          const color = share >= 0.66 ? colors.emerald : share >= 0.4 ? colors.amber : colors.red;
          return (
            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <div style={{ fontSize: 18, fontWeight: 600, opacity: grow, fontVariantNumeric: 'tabular-nums' }}>{Math.round(n * grow)}</div>
              <div
                style={{
                  width: '100%',
                  height: barH * share * grow,
                  borderRadius: 8,
                  background: `linear-gradient(180deg, ${color}, ${color}99)`,
                  boxShadow: `0 0 24px -6px ${color}`,
                }}
              />
              <div style={{ fontSize: 16, color: colors.muted }}>L{i + 1}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
