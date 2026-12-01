// Brand taken from the app: blue-700 accent, zinc neutrals, emerald/amber/red progress
// colours, Source Serif 4 headlines and Inter UI text (both OFL, bundled in public/fonts).
export const colors = {
  bg0: '#04060c',
  bg1: '#0a1224',
  accent: '#1d4ed8', // blue-700, the app's brand blue
  accentBright: '#60a5fa', // blue-400, for glows and text on dark
  text: '#f4f4f5',
  muted: '#a1a1aa',
  faint: '#52525b',
  card: '#0f172a',
  emerald: '#10b981',
  amber: '#f59e0b',
  red: '#f87171',
} as const;

export const fonts = {
  serif: '"Source Serif 4", Georgia, serif',
  sans: 'Inter, system-ui, sans-serif',
} as const;
