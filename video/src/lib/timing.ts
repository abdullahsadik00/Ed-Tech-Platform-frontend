import { Easing } from 'remotion';

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;

// Scene lengths in frames. Adjacent scenes overlap by TRANSITION frames, so the film
// runs sum(scenes) - 5 × TRANSITION = 2700 frames (90 s).
export const TRANSITION = 20;
export const SCENES = {
  opening: 250,
  problem: 310,
  solution: 370,
  features: 920,
  architecture: 470,
  closing: 480,
} as const;
export const TOTAL = Object.values(SCENES).reduce((a, b) => a + b, 0) - 5 * TRANSITION;

// Absolute start frame of each scene in the finished film (for the sound design).
export const START = {
  opening: 0,
  problem: SCENES.opening - TRANSITION,
  solution: SCENES.opening + SCENES.problem - 2 * TRANSITION,
  features: SCENES.opening + SCENES.problem + SCENES.solution - 3 * TRANSITION,
  architecture: SCENES.opening + SCENES.problem + SCENES.solution + SCENES.features - 4 * TRANSITION,
  closing: SCENES.opening + SCENES.problem + SCENES.solution + SCENES.features + SCENES.architecture - 5 * TRANSITION,
} as const;

/** Each feature beat in the features scene. */
export const BEAT = 230;

// One shared motion language: a soft "expo out" for reveals, a gentle in-out for camera moves.
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);
export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
