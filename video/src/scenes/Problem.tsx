import { AbsoluteFill, interpolate, random, useCurrentFrame } from 'remotion';
import { AnimatedText, Eyebrow } from '../components/AnimatedText';
import { Background } from '../components/Background';
import { colors, fonts } from '../lib/theme';
import { clamp, easeInOut, easeOut } from '../lib/timing';

// A neutral group chat (no messaging-app branding): the status quo the memo names.
const MESSAGES = [
  { me: true, text: 'Lesson 4 video 👉 youtu.be/…' },
  { me: false, text: 'Sir which video for today?' },
  { me: true, text: 'Notes PDF attached' },
  { me: false, text: 'Can you resend the link?' },
  { me: false, text: '👍' },
  { me: true, text: 'Test on Friday, revise chapters 1–3' },
  { me: false, text: 'I missed last week’s class' },
  { me: true, text: 'Did everyone watch lesson 3?' },
  { me: false, text: 'Link not opening' },
  { me: false, text: 'Which chapter is the test?' },
  { me: true, text: 'Lesson 5 video 👉 youtu.be/…' },
  { me: false, text: 'Sir please share again' },
];

const Bubble: React.FC<{ me: boolean; text: string; i: number }> = ({ me, text, i }) => (
  <div style={{ display: 'flex', justifyContent: me ? 'flex-end' : 'flex-start', marginBottom: 18 }}>
    <div
      style={{
        maxWidth: 520,
        padding: '18px 24px',
        borderRadius: 22,
        borderBottomRightRadius: me ? 6 : 22,
        borderBottomLeftRadius: me ? 22 : 6,
        backgroundColor: me ? 'rgba(29,78,216,0.85)' : 'rgba(39,39,42,0.92)',
        border: '1px solid rgba(255,255,255,0.08)',
        color: colors.text,
        fontFamily: fonts.sans,
        fontSize: 27,
        boxShadow: '0 10px 30px -10px rgba(0,0,0,0.6)',
      }}
    >
      {!me && (
        <div style={{ fontSize: 18, fontWeight: 600, color: ['#fca5a5', '#fcd34d', '#86efac', '#93c5fd'][i % 4], marginBottom: 4 }}>
          Student {Math.floor(random(`n${i}`) * 40) + 1}
        </div>
      )}
      {text}
    </div>
  </div>
);

const Beat: React.FC<{ text: string; at: number; out: number; accent?: string[] }> = ({ text, at, out, accent }) => (
  <AnimatedText
    text={text}
    at={at}
    outAt={out}
    stagger={4}
    accentWords={accent}
    accentColor={colors.red}
    style={{ position: 'absolute', top: 0, left: 0, width: 820, fontFamily: fonts.serif, fontSize: 92, fontWeight: 600, lineHeight: 1.05, color: colors.text, letterSpacing: '-0.02em' }}
  />
);

/** 8–18 s: lesson links buried in a busy group chat; three beats of the real problem. */
export const Problem: React.FC = () => {
  const frame = useCurrentFrame();
  // The chat keeps scrolling, faster as the scene goes on, then collapses into a point of light.
  const scroll = interpolate(frame, [0, 250], [0, 900], { ...clamp, easing: easeInOut });
  const collapse = interpolate(frame, [240, 300], [0, 1], { ...clamp, easing: easeInOut });

  return (
    <AbsoluteFill>
      <Background glowX={70} glowY={50} intensity={0.6} />
      <AbsoluteFill style={{ padding: '0 140px', flexDirection: 'row', alignItems: 'center' }}>
        <div style={{ position: 'relative', width: 860, height: 420, opacity: 1 - collapse }}>
          <Eyebrow text="Today, in most coaching centres" at={6} color={colors.accentBright} style={{ position: 'absolute', top: -90 }} />
          <Beat text="Links get buried." at={14} out={92} accent={['buried']} />
          <Beat text="“Did everyone watch it?”" at={104} out={182} />
          <Beat text="Parents ask. You guess." at={194} out={262} accent={['guess']} />
        </div>
        <div
          style={{
            position: 'absolute',
            right: 150,
            top: 0,
            width: 640,
            height: 1080,
            overflow: 'hidden',
            maskImage: 'linear-gradient(180deg, transparent 0%, black 18%, black 82%, transparent 100%)',
            scale: interpolate(collapse, [0, 1], [1, 0.05]),
            translate: `${interpolate(collapse, [0, 1], [0, -560])}px 0px`,
            filter: `blur(${collapse * 30}px)`,
            opacity: interpolate(collapse, [0, 0.8, 1], [1, 0.8, 0]),
          }}
        >
          <div style={{ translate: `0px ${1080 - scroll * 1.15}px` }}>
            {[...MESSAGES, ...MESSAGES].map((m, i) => (
              <div key={i} style={{ opacity: interpolate(frame, [i * 6, i * 6 + 12], [0, 1], { ...clamp, easing: easeOut }) }}>
                <Bubble me={m.me} text={m.text} i={i} />
              </div>
            ))}
          </div>
        </div>
      </AbsoluteFill>
      {/* The point of light the chat collapses into: the transition into the product. */}
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div
          style={{
            width: 40,
            height: 40,
            borderRadius: '50%',
            backgroundColor: '#dbeafe',
            boxShadow: '0 0 80px 40px rgba(96,165,250,0.9), 0 0 200px 120px rgba(29,78,216,0.6)',
            opacity: interpolate(frame, [255, 290], [0, 1], clamp),
            scale: interpolate(frame, [255, 310], [0.2, 1.4], { ...clamp, easing: easeOut }),
          }}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
