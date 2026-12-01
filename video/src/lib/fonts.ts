import { loadFont } from '@remotion/fonts';
import { staticFile } from 'remotion';

// Local font files (public/fonts). loadFont blocks rendering until each face is ready.
export const fontsReady = Promise.all([
  loadFont({ family: 'Source Serif 4', url: staticFile('fonts/SourceSerif4-latin-wght.woff2'), weight: '200 900' }),
  loadFont({ family: 'Inter', url: staticFile('fonts/Inter-Regular.otf'), weight: '400' }),
  loadFont({ family: 'Inter', url: staticFile('fonts/Inter-Medium.otf'), weight: '500' }),
  loadFont({ family: 'Inter', url: staticFile('fonts/Inter-SemiBold.otf'), weight: '600' }),
  loadFont({ family: 'Inter', url: staticFile('fonts/Inter-Bold.otf'), weight: '700' }),
]);
