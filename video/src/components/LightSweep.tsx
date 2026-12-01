import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { clamp, easeInOut } from '../lib/timing';

/** A diagonal band of light that crosses the frame once, from `at` over `duration` frames. */
export const LightSweep: React.FC<{ at?: number; duration?: number; strength?: number }> = ({ at = 0, duration = 50, strength = 0.18 }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [at, at + duration], [-40, 140], { ...clamp, easing: easeInOut });
  const visible = frame >= at && frame <= at + duration;
  if (!visible) return null;
  return (
    <AbsoluteFill
      style={{
        pointerEvents: 'none',
        mixBlendMode: 'screen',
        background: `linear-gradient(105deg, transparent ${p - 18}%, rgba(147,197,253,${strength}) ${p}%, transparent ${p + 18}%)`,
      }}
    />
  );
};
