import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { AnimatedText } from '../components/AnimatedText';
import { Background } from '../components/Background';
import { LightSweep } from '../components/LightSweep';
import { LogoMark, Wordmark } from '../components/Logo';
import { colors, fonts } from '../lib/theme';
import { clamp, easeInOut, easeOut } from '../lib/timing';

/** 0–8 s: logo draws in out of the dark, the name sets, the tagline lands. */
export const Opening: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Background glowY={46} intensity={interpolate(frame, [0, 60], [0.2, 1], { ...clamp, easing: easeOut })} />
      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          // Slow camera push across the whole scene.
          scale: interpolate(frame, [0, 250], [1.06, 1], { ...clamp, easing: easeInOut }),
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 40 }}>
          <LogoMark size={150} at={10} />
          <Wordmark size={170} at={55} stagger={4} />
        </div>
        <div style={{ height: 70 }} />
        <AnimatedText
          text="Run every batch in one place."
          at={110}
          stagger={4}
          style={{ fontFamily: fonts.serif, fontSize: 64, fontWeight: 500, color: colors.text, letterSpacing: '-0.01em' }}
        />
        <div style={{ height: 14 }} />
        <AnimatedText
          text="See who’s keeping up."
          at={140}
          stagger={5}
          style={{ fontFamily: fonts.serif, fontSize: 64, fontWeight: 500, fontStyle: 'italic', color: colors.accentBright }}
        />
      </AbsoluteFill>
      <LightSweep at={20} duration={70} strength={0.22} />
    </AbsoluteFill>
  );
};
