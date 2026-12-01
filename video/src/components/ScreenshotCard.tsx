import type { CSSProperties, ReactNode } from 'react';
import { Img, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { clamp, easeOut } from '../lib/timing';
import { colors, fonts } from '../lib/theme';

/** Screenshots are 2560×1600 captures of the real app (16:10). */
export const SHOT_RATIO = 1600 / 2560;

/**
 * A real screenshot presented as a floating, softly lit card. Overlays (highlights,
 * callouts, pointer) are children positioned in fractions of the screenshot, so they
 * stay pinned to the real UI at any card size.
 */
export const ScreenshotCard: React.FC<{
  src: string;
  width: number;
  url?: string;
  style?: CSSProperties;
  children?: ReactNode;
}> = ({ src, width, url, style, children }) => {
  const height = width * SHOT_RATIO;
  const bar = Math.round(width * 0.024);
  const radius = Math.round(width * 0.012);
  return (
    <div
      style={{
        position: 'absolute',
        width,
        height: height + bar,
        borderRadius: radius,
        backgroundColor: '#fff',
        border: '1px solid rgba(255,255,255,0.14)',
        boxShadow: '0 40px 120px -20px rgba(0,0,0,0.75), 0 0 0 1px rgba(96,165,250,0.08), 0 0 90px -10px rgba(29,78,216,0.45)',
        ...style,
      }}
    >
      <div
        style={{
          height: bar,
          display: 'flex',
          alignItems: 'center',
          gap: bar * 0.3,
          padding: `0 ${bar * 0.6}px`,
          backgroundColor: '#18181b',
          borderRadius: `${radius}px ${radius}px 0 0`,
          borderBottom: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        {['#f87171', '#fbbf24', '#34d399'].map((c) => (
          <div key={c} style={{ width: bar * 0.32, height: bar * 0.32, borderRadius: '50%', backgroundColor: c, opacity: 0.85 }} />
        ))}
        {url && (
          <div style={{ marginLeft: bar * 0.6, fontFamily: fonts.sans, fontSize: bar * 0.42, color: colors.muted }}>{url}</div>
        )}
      </div>
      <div style={{ position: 'relative', width, height }}>
        {/* Only the image is clipped to the card's corners, so callouts can extend past its edges. */}
        <Img src={staticFile(src)} style={{ width, height, display: 'block', borderRadius: `0 0 ${radius}px ${radius}px` }} />
        {children}
      </div>
    </div>
  );
};

/** A glowing rounded box around a region of the screenshot (fractions 0..1). */
export const Highlight: React.FC<{ x: number; y: number; w: number; h: number; at: number; color?: string }> = ({
  x,
  y,
  w,
  h,
  at,
  color = colors.accentBright,
}) => {
  const frame = useCurrentFrame();
  const pulse = 0.55 + 0.45 * Math.sin((frame - at) / 7);
  return (
    <div
      style={{
        position: 'absolute',
        left: `${x * 100}%`,
        top: `${y * 100}%`,
        width: `${w * 100}%`,
        height: `${h * 100}%`,
        borderRadius: 10,
        border: `3px solid ${color}`,
        boxShadow: `0 0 ${24 + 16 * pulse}px ${color}, inset 0 0 18px rgba(96,165,250,0.25)`,
        opacity: interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: easeOut }),
        scale: interpolate(frame, [at, at + 18], [1.08, 1], { ...clamp, easing: easeOut }),
      }}
    />
  );
};

/** A label connected to a point on the screenshot by a short line, popping in at `at`. */
export const Callout: React.FC<{
  x: number;
  y: number;
  at: number;
  text: string;
  dx?: number;
  dy?: number;
  color?: string;
}> = ({ x, y, at, text, dx = 60, dy = -70, color = colors.accent }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [at, at + 20], [0, 1], { ...clamp, easing: easeOut });
  const len = Math.hypot(dx, dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (
    <div style={{ position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, opacity: t }}>
      <div
        style={{
          position: 'absolute',
          width: 14,
          height: 14,
          left: -7,
          top: -7,
          borderRadius: '50%',
          backgroundColor: color,
          boxShadow: `0 0 0 ${6 + 6 * t}px rgba(29,78,216,0.25)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: -1,
          width: len * t,
          height: 2,
          backgroundColor: color,
          transformOrigin: '0 50%',
          rotate: `${angle}deg`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: dx,
          top: dy,
          translate: `${dx >= 0 ? '0%' : '-100%'} -50%`,
          scale: interpolate(t, [0, 1], [0.85, 1]),
          padding: '12px 20px',
          borderRadius: 999,
          backgroundColor: color,
          color: '#fff',
          fontFamily: fonts.sans,
          fontWeight: 600,
          fontSize: 24,
          whiteSpace: 'nowrap',
          boxShadow: '0 12px 30px -8px rgba(0,0,0,0.5)',
        }}
      >
        {text}
      </div>
    </div>
  );
};

type Waypoint = { frame: number; x: number; y: number; click?: boolean };

/** A cursor gliding between waypoints on the screenshot, with a ripple on clicks. */
export const Pointer: React.FC<{ path: Waypoint[] }> = ({ path }) => {
  const frame = useCurrentFrame();
  if (frame < path[0].frame - 10) return null;
  const frames = path.map((p) => p.frame);
  const x = interpolate(frame, frames, path.map((p) => p.x), { ...clamp, easing: easeOut });
  const y = interpolate(frame, frames, path.map((p) => p.y), { ...clamp, easing: easeOut });
  const click = path.find((p) => p.click && frame >= p.frame && frame < p.frame + 22);
  const r = click ? interpolate(frame, [click.frame, click.frame + 22], [0, 1], clamp) : 0;
  return (
    <div
      style={{
        position: 'absolute',
        left: `${x * 100}%`,
        top: `${y * 100}%`,
        opacity: interpolate(frame, [path[0].frame - 10, path[0].frame], [0, 1], clamp),
      }}
    >
      {click && (
        <div
          style={{
            position: 'absolute',
            width: 70,
            height: 70,
            left: -35,
            top: -35,
            borderRadius: '50%',
            border: `3px solid ${colors.accentBright}`,
            opacity: 1 - r,
            scale: 0.3 + r,
          }}
        />
      )}
      <svg width="34" height="40" viewBox="0 0 24 28" style={{ position: 'absolute', left: -4, top: -3, filter: 'drop-shadow(0 6px 10px rgba(0,0,0,0.45))', scale: click ? interpolate(r, [0, 0.3, 1], [1, 0.85, 1]) : 1 }}>
        <path d="M2 2 L2 22 L7.5 16.5 L11 25 L14.5 23.5 L11 15 L19 15 Z" fill="#fff" stroke="#111" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    </div>
  );
};
