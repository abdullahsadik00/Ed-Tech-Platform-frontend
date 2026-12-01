import type { ReactNode } from 'react';
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { AnimatedText, Eyebrow } from '../components/AnimatedText';
import { Background } from '../components/Background';
import { ProgressChart } from '../components/ProgressChart';
import { Callout, Highlight, Pointer, ScreenshotCard } from '../components/ScreenshotCard';
import { colors, fonts } from '../lib/theme';
import { BEAT, clamp, easeInOut, easeOut } from '../lib/timing';

const OVERLAP = 6;

/** One feature: a number, a title, a benefit line, and the real screen with its annotations. */
const FeatureBeat: React.FC<{
  n: string;
  label: string;
  title: string;
  body: string;
  shot: string;
  url: string;
  overlays: ReactNode;
  aside?: ReactNode;
  /** The last beat doesn't fade itself out: the scene transition does. */
  last?: boolean;
}> = ({ n, label, title, body, shot, url, overlays, aside, last }) => {
  const frame = useCurrentFrame();
  // Beats overlap by OVERLAP frames so one hands over to the next without an empty frame.
  const enter = interpolate(frame, [0, 20], [0, 1], { ...clamp, easing: easeOut });
  const exit = last ? 0 : interpolate(frame, [BEAT - 14, BEAT + OVERLAP], [0, 1], { ...clamp, easing: easeInOut });
  return (
    <AbsoluteFill style={{ opacity: 1 - exit }}>
      <div style={{ position: 'absolute', left: 110, top: 190, width: 540 }}>
        <div
          style={{
            fontFamily: fonts.serif,
            fontSize: 120,
            fontWeight: 600,
            lineHeight: 1,
            color: 'transparent',
            WebkitTextStroke: '2px rgba(96,165,250,0.55)',
            opacity: enter,
            translate: `0px ${interpolate(enter, [0, 1], [30, 0])}px`,
          }}
        >
          {n}
        </div>
        <Eyebrow text={label} at={6} color={colors.accentBright} style={{ marginTop: 18 }} />
        <AnimatedText
          text={title}
          at={12}
          stagger={3}
          style={{ marginTop: 16, fontFamily: fonts.serif, fontSize: 58, fontWeight: 600, lineHeight: 1.08, letterSpacing: '-0.015em', color: colors.text }}
        />
        <AnimatedText
          text={body}
          at={34}
          stagger={1.5}
          duration={18}
          style={{ marginTop: 26, fontFamily: fonts.sans, fontSize: 27, lineHeight: 1.45, color: colors.muted }}
        />
        {aside}
      </div>
      <ScreenshotCard
        src={shot}
        width={1110}
        url={url}
        style={{
          left: 700,
          top: 175,
          opacity: enter,
          translate: `${interpolate(enter, [0, 1], [140, 0]) + interpolate(exit, [0, 1], [0, -80])}px ${interpolate(frame, [0, BEAT], [10, -10])}px`,
          scale: interpolate(frame, [0, BEAT], [0.98, 1.03], { ...clamp, easing: easeInOut }),
        }}
      >
        {overlays}
      </ScreenshotCard>
    </AbsoluteFill>
  );
};

/** 30–60 s: four beats, each a real screen of the demo centre. */
export const Features: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill>
      <Background glowX={65} glowY={45} />
      <Sequence name="Private space" from={0} durationInFrames={BEAT + OVERLAP} premountFor={fps}>
        <FeatureBeat
          n="01"
          label="Your centre"
          title="A private space for your centre."
          body="Invite teachers and students by email. Only the people you invite can see your batches."
          shot="shots/members.png"
          url="edtech · /teacher/members"
          overlays={
            <>
              <Highlight x={0.225} y={0.31} w={0.6} h={0.08} at={48} />
              <Callout x={0.43} y={0.31} at={56} text="Invite anyone by email" dx={-40} dy={-60} />
              <Pointer path={[{ frame: 70, x: 0.92, y: 0.75 }, { frame: 100, x: 0.756, y: 0.346, click: true }, { frame: 150, x: 0.7, y: 0.46 }]} />
              <Callout x={0.7} y={0.458} at={150} text="Owner, admins, teachers, learners" dx={-60} dy={110} />
            </>
          }
        />
      </Sequence>
      <Sequence name="Course builder" from={BEAT} durationInFrames={BEAT + OVERLAP} premountFor={fps}>
        <FeatureBeat
          n="02"
          label="Your batches"
          title="Build each batch, week by week."
          body="A video or notes link for every lesson. Reorder anytime. One click shows who’s keeping up."
          shot="shots/editor.png"
          url="edtech · /teacher/courses/…/edit"
          overlays={
            <>
              <Highlight x={0.34} y={0.22} w={0.525} h={0.06} at={44} />
              <Callout x={0.37} y={0.28} at={52} text="Organised week by week" dx={-20} dy={90} />
              <Pointer
                path={[
                  { frame: 80, x: 0.6, y: 0.6 },
                  { frame: 108, x: 0.755, y: 0.25, click: true },
                  { frame: 150, x: 0.64, y: 0.114, click: true },
                  { frame: 200, x: 0.64, y: 0.114 },
                ]}
              />
              <Callout x={0.755} y={0.25} at={114} text="Reorder anytime" dx={50} dy={80} />
              <Callout x={0.64} y={0.114} at={158} text="See who’s keeping up" dx={-60} dy={70} />
            </>
          }
        />
      </Sequence>
      <Sequence name="Player" from={2 * BEAT} durationInFrames={BEAT + OVERLAP} premountFor={fps}>
        <FeatureBeat
          n="03"
          label="Your students"
          title="Students learn, lesson by lesson."
          body="On any phone or laptop. Every lesson they finish is recorded for you."
          shot="shots/player.png"
          url="edtech · /learn/…"
          overlays={
            <>
              {[0.217, 0.257, 0.297, 0.377, 0.417].map((y, i) => (
                <Highlight key={y} x={0.008} y={y - 0.02} w={0.212} h={0.04} at={44 + i * 12} color={colors.emerald} />
              ))}
              <Callout x={0.2} y={0.103} at={120} text="Progress updates as they finish" dx={110} dy={40} color={colors.emerald} />
              <Callout x={0.906} y={0.302} at={150} text="Finished" dx={-50} dy={90} color={colors.emerald} />
            </>
          }
        />
      </Sequence>
      <Sequence name="Learners" from={3 * BEAT} durationInFrames={BEAT + OVERLAP} premountFor={fps}>
        <FeatureBeat
          n="04"
          label="Your answer"
          title="See who’s keeping up."
          body="A tick for every finished lesson. Spot who’s falling behind before the test."
          shot="shots/learners.png"
          url="edtech · /teacher/courses/…/learners"
          last
          overlays={
            <>
              <Highlight x={0.21} y={0.152} w={0.2} h={0.042} at={40} />
              <Callout x={0.41} y={0.172} at={48} text="4 students below 40%" dx={60} dy={-50} />
              <Highlight x={0.2} y={0.885} w={0.775} h={0.058} at={92} color={colors.red} />
              <Callout x={0.53} y={0.885} at={100} text="Falling behind" dx={60} dy={-70} color="#dc2626" />
            </>
          }
          aside={
            <div style={{ marginTop: 30 }}>
              <ProgressChart at={118} width={480} barH={120} />
            </div>
          }
        />
      </Sequence>
    </AbsoluteFill>
  );
};
