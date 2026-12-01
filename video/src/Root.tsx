import { Composition } from 'remotion';
import { FPS, HEIGHT, TOTAL, WIDTH } from './lib/timing';
import { EdTechOverview } from './Video';

export const RemotionRoot: React.FC = () => (
  <Composition id="EdTechOverview" component={EdTechOverview} durationInFrames={TOTAL} fps={FPS} width={WIDTH} height={HEIGHT} />
);
