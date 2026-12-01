import { interpolate, useCurrentFrame } from 'remotion';
import { clamp, easeOut } from '../lib/timing';
import { colors, fonts } from '../lib/theme';

// Only what's in the repositories: React + Vite SPA on Vercel with a CSP, the /api
// rewrite, the Express API with its middleware, Prisma, PostgreSQL, and CI.
type Node = { id: string; x: number; y: number; w: number; title: string; lines: string[]; at: number };
const NODES: Node[] = [
  { id: 'web', x: 60, y: 150, w: 330, title: 'Web app', lines: ['React 18 · Vite', 'TypeScript · TanStack Query'], at: 10 },
  { id: 'edge', x: 470, y: 150, w: 330, title: 'Vercel', lines: ['Strict CSP + security headers', '/api rewrite, same-origin'], at: 30 },
  { id: 'api', x: 880, y: 110, w: 400, title: 'Express API', lines: ['TypeScript · Zod validation'], at: 50 },
  { id: 'orm', x: 1360, y: 150, w: 260, title: 'Prisma', lines: ['Tenant guard in the client'], at: 70 },
  { id: 'db', x: 1360, y: 400, w: 260, title: 'PostgreSQL', lines: ['Neon in production'], at: 90 },
];
const CHIPS = ['Cookie sessions', 'Rate limits', 'Tenant checks', 'Audit log'];
const EDGES: [string, string, number][] = [
  ['web', 'edge', 40],
  ['edge', 'api', 60],
  ['api', 'orm', 80],
  ['orm', 'db', 100],
];
const NODE_H = 170;

const center = (n: Node, side: 'right' | 'left' | 'bottom' | 'top') =>
  side === 'right' ? [n.x + n.w, n.y + NODE_H / 2] : side === 'left' ? [n.x, n.y + NODE_H / 2] : side === 'bottom' ? [n.x + n.w / 2, n.y + NODE_H] : [n.x + n.w / 2, n.y];

export const ArchitectureDiagram: React.FC = () => {
  const frame = useCurrentFrame();
  const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));

  return (
    <div style={{ position: 'relative', width: 1680, height: 640, fontFamily: fonts.sans }}>
      <svg width={1680} height={640} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <defs>
          <linearGradient id="edge" x1="0" x2="1">
            <stop offset="0" stopColor={colors.accentBright} stopOpacity="0.2" />
            <stop offset="1" stopColor={colors.accentBright} stopOpacity="0.9" />
          </linearGradient>
        </defs>
        {EDGES.map(([a, b, at]) => {
          const A = byId[a];
          const B = byId[b];
          const vertical = a === 'orm';
          const [x1, y1] = vertical ? center(A, 'bottom') : center(A, 'right');
          const [x2, y2] = vertical ? center(B, 'top') : center(B, 'left');
          const draw = interpolate(frame, [at, at + 25], [1, 0], { ...clamp, easing: easeOut });
          // A packet of light travelling along the edge, looping once the edge is drawn.
          const loop = ((frame - at - 25) % 45) / 45;
          const show = frame > at + 25;
          return (
            <g key={a + b}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="url(#edge)" strokeWidth={3} pathLength={1} strokeDasharray={1} strokeDashoffset={draw} />
              {show && (
                <circle
                  cx={x1 + (x2 - x1) * loop}
                  cy={y1 + (y2 - y1) * loop}
                  r={7}
                  fill={colors.accentBright}
                  style={{ filter: 'drop-shadow(0 0 10px #60a5fa)' }}
                />
              )}
            </g>
          );
        })}
      </svg>

      {NODES.map((n) => {
        const t = interpolate(frame, [n.at, n.at + 22], [0, 1], { ...clamp, easing: easeOut });
        return (
          <div
            key={n.id}
            style={{
              position: 'absolute',
              left: n.x,
              top: n.y,
              width: n.w,
              height: n.id === 'api' ? NODE_H + 80 : NODE_H,
              padding: '26px 28px',
              boxSizing: 'border-box',
              borderRadius: 20,
              background: 'linear-gradient(180deg, rgba(30,41,59,0.92), rgba(15,23,42,0.92))',
              border: `1px solid ${n.id === 'api' ? 'rgba(96,165,250,0.55)' : 'rgba(148,163,184,0.22)'}`,
              boxShadow: `0 24px 60px -20px rgba(0,0,0,0.7)${n.id === 'api' ? ', 0 0 60px -10px rgba(29,78,216,0.6)' : ''}`,
              opacity: t,
              scale: interpolate(t, [0, 1], [0.92, 1]),
              translate: `0px ${interpolate(t, [0, 1], [24, 0])}px`,
              color: colors.text,
            }}
          >
            <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: '-0.01em' }}>{n.title}</div>
            {n.lines.map((l) => (
              <div key={l} style={{ fontSize: 20, color: colors.muted, marginTop: 8 }}>
                {l}
              </div>
            ))}
            {n.id === 'api' && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
                {CHIPS.map((c, i) => {
                  const s = n.at + 30 + i * 8;
                  return (
                    <div
                      key={c}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 999,
                        fontSize: 18,
                        fontWeight: 600,
                        color: '#dbeafe',
                        backgroundColor: 'rgba(29,78,216,0.35)',
                        border: '1px solid rgba(96,165,250,0.45)',
                        opacity: interpolate(frame, [s, s + 14], [0, 1], clamp),
                        translate: `0px ${interpolate(frame, [s, s + 18], [10, 0], { ...clamp, easing: easeOut })}px`,
                      }}
                    >
                      {c}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      {/* CI rail */}
      <div
        style={{
          position: 'absolute',
          left: 60,
          top: 470,
          width: 1220,
          display: 'flex',
          alignItems: 'center',
          gap: 18,
          padding: '20px 28px',
          borderRadius: 18,
          border: '1px dashed rgba(148,163,184,0.35)',
          color: colors.muted,
          fontSize: 22,
          opacity: interpolate(frame, [120, 140], [0, 1], clamp),
          translate: `0px ${interpolate(frame, [120, 145], [20, 0], { ...clamp, easing: easeOut })}px`,
        }}
      >
        <span style={{ color: colors.text, fontWeight: 700 }}>Every change, checked</span>
        <span>Vitest · 61 Playwright browser tests · CodeQL · Dependabot</span>
      </div>
    </div>
  );
};
