import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { colors } from '../lib/theme';

const PARTICLES = Array.from({ length: 46 }, (_, i) => ({
  x: random(`x${i}`) * 100,
  y: random(`y${i}`) * 100,
  size: 1 + random(`s${i}`) * 2.2,
  speed: 0.02 + random(`v${i}`) * 0.05,
  alpha: 0.15 + random(`a${i}`) * 0.35,
}));

/**
 * The film's dark stage: deep navy gradient, a slowly drifting brand-blue glow,
 * a faint grid and slow particles. Kept quiet (≤ 8% contrast) so content leads.
 */
export const Background: React.FC<{ glowX?: number; glowY?: number; intensity?: number }> = ({
  glowX = 50,
  glowY = 40,
  intensity = 1,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const driftX = glowX + Math.sin(frame / 120) * 6;
  const driftY = glowY + Math.cos(frame / 150) * 4;

  return (
    <AbsoluteFill style={{ backgroundColor: colors.bg0, overflow: 'hidden' }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(1200px 800px at ${driftX}% ${driftY}%, rgba(29,78,216,${0.32 * intensity}), transparent 60%),
            radial-gradient(900px 700px at ${100 - driftX}% ${100 - driftY}%, rgba(56,189,248,${0.08 * intensity}), transparent 65%),
            linear-gradient(180deg, ${colors.bg1} 0%, ${colors.bg0} 70%)`,
        }}
      />
      <AbsoluteFill
        style={{
          opacity: 0.06,
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.9) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.9) 1px, transparent 1px)',
          backgroundSize: '96px 96px',
          backgroundPosition: `${(-frame * 0.15) % 96}px ${(-frame * 0.1) % 96}px`,
          maskImage: 'radial-gradient(ellipse 70% 60% at 50% 45%, black 30%, transparent 75%)',
        }}
      />
      {PARTICLES.map((p, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: ((p.x + frame * p.speed) % 100) * (width / 100),
            top: ((p.y - frame * p.speed * 0.6 + 100) % 100) * (height / 100),
            width: p.size,
            height: p.size,
            borderRadius: '50%',
            backgroundColor: colors.accentBright,
            opacity: p.alpha * interpolate(Math.sin(frame / 40 + i), [-1, 1], [0.4, 1]),
            boxShadow: `0 0 ${p.size * 4}px rgba(96,165,250,0.6)`,
          }}
        />
      ))}
      {/* Vignette */}
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.55) 100%)' }} />
    </AbsoluteFill>
  );
};
