import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { AnimatedText, Eyebrow } from '../components/AnimatedText';
import { ArchitectureDiagram } from '../components/ArchitectureDiagram';
import { Background } from '../components/Background';
import { colors, fonts } from '../lib/theme';
import { clamp, easeInOut } from '../lib/timing';

/** 60–75 s: the technical foundation, drawn as it really is. */
export const Architecture: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Background glowX={50} glowY={70} intensity={0.8} />
      <div style={{ position: 'absolute', left: 120, top: 80 }}>
        <Eyebrow text="Under the hood" at={4} color={colors.accentBright} />
        <AnimatedText
          text="Open source, and built to keep every centre’s data separate."
          at={12}
          stagger={3}
          style={{ marginTop: 18, width: 1500, fontFamily: fonts.serif, fontSize: 56, fontWeight: 600, letterSpacing: '-0.015em', lineHeight: 1.1, color: colors.text }}
        />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: 330,
          scale: interpolate(frame, [0, 470], [0.98, 1.02], { ...clamp, easing: easeInOut }),
          transformOrigin: 'left top',
        }}
      >
        <ArchitectureDiagram />
      </div>
      <AnimatedText
        text="Organisations stay isolated in two layers: the API’s checks, and the database client."
        at={230}
        stagger={2}
        style={{ position: 'absolute', left: 120, bottom: 70, width: 1680, fontFamily: fonts.sans, fontSize: 30, color: colors.muted }}
        accentWords={['two', 'layers']}
        accentColor={colors.text}
      />
    </AbsoluteFill>
  );
};
