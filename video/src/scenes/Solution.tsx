import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { AnimatedText, Eyebrow } from '../components/AnimatedText';
import { Background } from '../components/Background';
import { Callout, Highlight, ScreenshotCard } from '../components/ScreenshotCard';
import { colors, fonts } from '../lib/theme';
import { clamp, easeInOut, easeOut } from '../lib/timing';

/** 18–30 s: the light opens into the real product; the owner's dashboard tilts in. */
export const Solution: React.FC = () => {
  const frame = useCurrentFrame();
  const reveal = interpolate(frame, [6, 70], [0, 1], { ...clamp, easing: easeOut });
  const flash = interpolate(frame, [0, 26], [1, 0], { ...clamp, easing: easeOut });

  return (
    <AbsoluteFill>
      <Background glowY={60} />
      <AbsoluteFill style={{ perspective: 2200 }}>
        {/* Catalog card behind, for depth (parallax: moves slower). */}
        <ScreenshotCard
          src="shots/catalog.png"
          width={820}
          url="edtech · /courses"
          style={{
            left: 1000,
            top: 330,
            opacity: interpolate(frame, [70, 100], [0, 0.85], clamp),
            translate: `${interpolate(frame, [70, 370], [60, -30], clamp)}px 0px`,
            rotate: '0deg',
            filter: 'brightness(0.9)',
          }}
        />
        {/* The owner's dashboard: tilts from perspective to flat, then a slow push-in. */}
        <ScreenshotCard
          src="shots/dashboard.png"
          width={1020}
          url="edtech · /teacher · Sharma Classes"
          style={{
            left: 120,
            top: 300,
            opacity: reveal,
            transform: `rotateX(${interpolate(reveal, [0, 1], [32, 0])}deg) rotateY(${interpolate(reveal, [0, 1], [-18, 0])}deg)`,
            scale: interpolate(frame, [6, 70, 370], [0.82, 1, 1.05], { ...clamp, easing: easeInOut }),
            translate: `${interpolate(frame, [6, 370], [0, -20], clamp)}px ${interpolate(frame, [6, 70], [120, 0], { ...clamp, easing: easeOut })}px`,
          }}
        >
          <Highlight x={0.565} y={0.285} w={0.17} h={0.12} at={190} />
          <Callout x={0.65} y={0.4} at={200} text="Demo centre: 2 batches, 20 enrolments" dx={40} dy={110} />
        </ScreenshotCard>
      </AbsoluteFill>

      <div style={{ position: 'absolute', left: 120, top: 80, width: 1600 }}>
        <Eyebrow text="Meet EdTech" at={40} color={colors.accentBright} />
        <div style={{ height: 18 }} />
        <AnimatedText
          text="Your centre’s lessons, students and progress, in one private space."
          at={58}
          stagger={3}
          style={{ fontFamily: fonts.serif, fontSize: 60, fontWeight: 600, color: colors.text, letterSpacing: '-0.015em', lineHeight: 1.1, width: 1500 }}
          accentWords={['private']}
          accentColor={colors.accentBright}
        />
      </div>

      {/* The light from the previous scene washing out. */}
      <AbsoluteFill style={{ backgroundColor: '#dbeafe', opacity: flash * 0.85 }} />
    </AbsoluteFill>
  );
};
