import { Audio } from '@remotion/media';
import { Sequence, interpolate, staticFile } from 'remotion';
import { BEAT, START, TOTAL, clamp } from './lib/timing';

// All audio is original, synthesised by scripts/make-audio.mjs. Effects sit well under the score.
type Cue = { at: number; file: string; volume: number };

const F = START.features;
const CUES: Cue[] = [
  // Opening: the logo lands.
  { at: 10, file: 'hit.wav', volume: 0.55 },
  // Scene changes.
  { at: START.problem - 8, file: 'whoosh.wav', volume: 0.4 },
  { at: START.solution - 66, file: 'riser.wav', volume: 0.45 },
  { at: START.solution + 200, file: 'pop.wav', volume: 0.35 },
  { at: F - 8, file: 'whoosh.wav', volume: 0.4 },
  // Features: a whoosh per beat, ticks on pointer clicks, pops on callouts.
  ...[1, 2, 3].map((i) => ({ at: F + i * BEAT - 8, file: 'whoosh.wav', volume: 0.3 })),
  { at: F + 100, file: 'tick.wav', volume: 0.5 },
  { at: F + BEAT + 108, file: 'tick.wav', volume: 0.5 },
  { at: F + BEAT + 150, file: 'tick.wav', volume: 0.5 },
  ...[56, 150].map((t) => ({ at: F + t, file: 'pop.wav', volume: 0.3 })),
  ...[52, 114, 158].map((t) => ({ at: F + BEAT + t, file: 'pop.wav', volume: 0.3 })),
  ...[120, 150].map((t) => ({ at: F + 2 * BEAT + t, file: 'pop.wav', volume: 0.3 })),
  ...[48, 100].map((t) => ({ at: F + 3 * BEAT + t, file: 'pop.wav', volume: 0.3 })),
  { at: START.architecture - 8, file: 'whoosh.wav', volume: 0.4 },
  // Closing: the logo returns.
  { at: START.closing - 8, file: 'whoosh.wav', volume: 0.35 },
  { at: START.closing + 8, file: 'hit.wav', volume: 0.5 },
];

export const SoundDesign: React.FC = () => (
  <>
    <Audio
      src={staticFile('audio/score.mp3')}
      volume={(f) => interpolate(f, [0, 30, TOTAL - 75, TOTAL - 5], [0, 0.9, 0.9, 0], clamp)}
    />
    {CUES.map((c, i) => (
      <Sequence key={i} from={c.at} durationInFrames={110} name={`sfx ${c.file}`} layout="none">
        <Audio src={staticFile(`audio/${c.file}`)} volume={c.volume} />
      </Sequence>
    ))}
  </>
);
