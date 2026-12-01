import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { AnimatedText } from '../components/AnimatedText';
import { Background } from '../components/Background';
import { LightSweep } from '../components/LightSweep';
import { LogoMark, Wordmark } from '../components/Logo';
import { colors, fonts } from '../lib/theme';
import { clamp, easeInOut, easeOut } from '../lib/timing';

/** 75–90 s: the logo returns, the promise, the invitation, fade to black. */
export const Closing: React.FC = () => {
  const frame = useCurrentFrame();
  const cta = interpolate(frame, [190, 220], [0, 1], { ...clamp, easing: easeOut });
  return (
    <AbsoluteFill>
      <Background glowY={42} />
      <AbsoluteFill
        style={{
          alignItems: 'center',
          justifyContent: 'center',
          scale: interpolate(frame, [0, 480], [1.04, 1], { ...clamp, easing: easeInOut }),
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
          <LogoMark size={96} at={6} />
          <Wordmark size={104} at={30} stagger={3} />
        </div>
        <div style={{ height: 64 }} />
        <AnimatedText
          text="Stop chasing students."
          at={70}
          stagger={5}
          style={{ fontFamily: fonts.serif, fontSize: 84, fontWeight: 600, color: colors.text, letterSpacing: '-0.02em' }}
        />
        <AnimatedText
          text="See who’s keeping up."
          at={110}
          stagger={5}
          style={{ marginTop: 6, fontFamily: fonts.serif, fontSize: 84, fontWeight: 600, fontStyle: 'italic', color: colors.accentBright, letterSpacing: '-0.02em' }}
        />
        <div style={{ height: 64 }} />
        <div
          style={{
            padding: '22px 44px',
            borderRadius: 999,
            backgroundColor: colors.accent,
            color: '#fff',
            fontFamily: fonts.sans,
            fontSize: 34,
            fontWeight: 600,
            boxShadow: `0 0 ${40 + 20 * Math.sin(frame / 12)}px rgba(29,78,216,0.7)`,
            opacity: cta,
            scale: interpolate(cta, [0, 1], [0.9, 1]),
          }}
        >
          Start a free 4-week pilot
        </div>
        <div
          style={{
            marginTop: 26,
            fontFamily: fonts.sans,
            fontSize: 28,
            color: colors.muted,
            letterSpacing: '0.01em',
            opacity: interpolate(frame, [220, 245], [0, 1], { ...clamp, easing: easeOut }),
          }}
        >
          ed-tech-platform-frontend-two.vercel.app/coaching
        </div>
      </AbsoluteFill>
      <LightSweep at={40} duration={70} strength={0.16} />
      {/* Fade to black. */}
      <AbsoluteFill style={{ backgroundColor: '#000', opacity: interpolate(frame, [415, 475], [0, 1], { ...clamp, easing: easeInOut }) }} />
    </AbsoluteFill>
  );
};
