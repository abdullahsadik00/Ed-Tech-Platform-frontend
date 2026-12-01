import { linearTiming, TransitionSeries } from '@remotion/transitions';
import { fade } from '@remotion/transitions/fade';
import { AbsoluteFill } from 'remotion';
import { colors } from './lib/theme';
import { SCENES, TRANSITION } from './lib/timing';
import { Architecture } from './scenes/Architecture';
import { Closing } from './scenes/Closing';
import { Features } from './scenes/Features';
import { Opening } from './scenes/Opening';
import { Problem } from './scenes/Problem';
import { Solution } from './scenes/Solution';
import { SoundDesign } from './SoundDesign';

const t = () => <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: TRANSITION })} />;

/** The 90-second overview: six scenes cross-fading into each other, with the score on top. */
export const EdTechOverview: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: colors.bg0 }}>
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={SCENES.opening} name="Opening">
        <Opening />
      </TransitionSeries.Sequence>
      {t()}
      <TransitionSeries.Sequence durationInFrames={SCENES.problem} name="Problem">
        <Problem />
      </TransitionSeries.Sequence>
      {t()}
      <TransitionSeries.Sequence durationInFrames={SCENES.solution} name="Solution">
        <Solution />
      </TransitionSeries.Sequence>
      {t()}
      <TransitionSeries.Sequence durationInFrames={SCENES.features} name="Features">
        <Features />
      </TransitionSeries.Sequence>
      {t()}
      <TransitionSeries.Sequence durationInFrames={SCENES.architecture} name="Architecture">
        <Architecture />
      </TransitionSeries.Sequence>
      {t()}
      <TransitionSeries.Sequence durationInFrames={SCENES.closing} name="Closing">
        <Closing />
      </TransitionSeries.Sequence>
    </TransitionSeries>
    <SoundDesign />
  </AbsoluteFill>
);
