// Generates the film's original audio: an ambient score and UI sound effects,
// synthesised from scratch (no samples, no third-party audio), so there is nothing
// to license. ffmpeg adds reverb, loudness normalisation and MP3 encoding.
//
//   npm run audio      (needs ffmpeg on PATH)
//
// Writes public/audio/{score.mp3, whoosh.wav, tick.wav, pop.wav, riser.wav, hit.wav}.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SR = 44100;
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'audio');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'edtech-audio-'));
fs.mkdirSync(out, { recursive: true });

// Deterministic noise, so every run produces identical files.
let seed = 42;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
const noise = () => rand() * 2 - 1;
const TAU = Math.PI * 2;
const midi = (n) => 440 * 2 ** ((n - 69) / 12);
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

function writeWav(file, left, right = left) {
  const n = left.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(n * 4, 40);
  let peak = 1e-9;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  const gain = 0.5 / peak; // -6 dBFS peak; final loudness is set by ffmpeg / Remotion volume
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, left[i] * gain)) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, right[i] * gain)) * 32767), 46 + i * 4);
  }
  fs.writeFileSync(file, buf);
}

// One-pole low-pass, for softening noise.
function lowpass(arr, cutoff) {
  const a = Math.exp((-TAU * cutoff) / SR);
  let y = 0;
  return arr.map((x) => (y = (1 - a) * x + a * y));
}

// ---------- Score: 90 s, ambient pad + sub + soft bells, shaped to the storyboard ----------
const DUR = 90;
const N = DUR * SR;
const L = new Float32Array(N);
const R = new Float32Array(N);

// Chords (MIDI notes): Fmaj7, Am7, Cmaj7, G6; one every 8 s, last one rings out.
const progression = [
  [53, 57, 60, 64], [57, 60, 64, 67], [48, 55, 59, 64], [55, 59, 62, 64],
];
// Overall intensity across the film (0..1), matching the scenes.
const intensity = (t) =>
  t < 8 ? 0.35 + 0.35 * smooth(t / 6) // opening swell
    : t < 18 ? 0.45 // problem: held back
      : t < 30 ? 0.6 + 0.2 * smooth((t - 18) / 4) // solution: lift
        : t < 60 ? 0.85 // features
          : t < 75 ? 0.75 // architecture
            : 0.8 * (1 - smooth((t - 84) / 6)); // closing, fade to silence by 90 s

const CHORD_LEN = 8;
const chords = Math.ceil(DUR / CHORD_LEN);
for (let c = 0; c < chords; c++) {
  const start = c * CHORD_LEN;
  const notes = c === chords - 1 ? progression[0] : progression[c % progression.length];
  const s0 = Math.floor(start * SR);
  const s1 = Math.min(N, Math.floor((start + CHORD_LEN + 3) * SR)); // 3 s overlap tail
  for (const note of notes) {
    const f = midi(note);
    for (let i = s0; i < s1; i++) {
      const t = (i - s0) / SR;
      const env = smooth(t / 2.5) * (1 - smooth((t - CHORD_LEN) / 3));
      const tt = i / SR;
      const wob = 1 + 0.002 * Math.sin(TAU * 0.13 * tt + note);
      const lv = Math.sin(TAU * f * 0.9985 * wob * tt) + 0.22 * Math.sin(TAU * 2 * f * tt) + 0.06 * Math.sin(TAU * 3 * f * tt);
      const rv = Math.sin(TAU * f * 1.0015 * wob * tt) + 0.22 * Math.sin(TAU * 2 * f * tt + 0.4) + 0.06 * Math.sin(TAU * 3 * f * tt);
      const g = 0.06 * env * intensity(tt);
      L[i] += lv * g;
      R[i] += rv * g;
    }
  }
  // Sub bass on the chord root, from the solution onwards.
  const root = midi(notes[0] - 12);
  for (let i = s0; i < s1; i++) {
    const t = (i - s0) / SR;
    const tt = i / SR;
    if (tt < 18) continue;
    const env = smooth(t / 1.5) * (1 - smooth((t - CHORD_LEN) / 2.5));
    const v = Math.sin(TAU * root * tt) * 0.09 * env * intensity(tt);
    L[i] += v;
    R[i] += v;
  }
}

// Soft bell arpeggio through the features and architecture (30–75 s), 100 BPM eighths.
const step = 60 / 100 / 2;
for (let t0 = 30; t0 < 75; t0 += step) {
  const k = Math.round((t0 - 30) / step);
  if (k % 8 === 7) continue; // a breath every bar
  const chord = progression[Math.floor(t0 / CHORD_LEN) % progression.length];
  const note = chord[[0, 2, 1, 3, 2, 1, 3, 0][k % 8]] + 12;
  const f = midi(note);
  const pan = 0.5 + 0.3 * Math.sin(k * 0.9);
  const s0 = Math.floor(t0 * SR);
  for (let i = s0; i < Math.min(N, s0 + 1.6 * SR); i++) {
    const t = (i - s0) / SR;
    const v = (Math.sin(TAU * f * t) + 0.25 * Math.sin(TAU * 2.01 * f * t)) * Math.exp(-t * 3.2) * Math.min(1, t * 400) * 0.035 * intensity(i / SR);
    L[i] += v * (1 - pan);
    R[i] += v * pan;
  }
}
// Gentle fade in from silence.
for (let i = 0; i < SR; i++) {
  L[i] *= i / SR;
  R[i] *= i / SR;
}
writeWav(path.join(tmp, 'score.wav'), L, R);

// ---------- Sound effects ----------
const sfx = (seconds, fn) => {
  const n = Math.floor(seconds * SR);
  const l = new Float32Array(n);
  const r = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const [a, b] = fn(i / SR, i);
    l[i] = a;
    r[i] = b;
  }
  return [l, r];
};

// Whoosh: band-limited noise sweeping up then down, panned left to right.
{
  const dur = 0.9;
  const raw = Array.from({ length: Math.floor(dur * SR) }, noise);
  const soft = lowpass(lowpass(raw, 1800), 2400);
  const [l, r] = sfx(dur, (t, i) => {
    const env = Math.sin(Math.PI * Math.min(1, t / dur)) ** 2;
    const pan = t / dur;
    const v = soft[i] * env;
    return [v * (1 - pan * 0.7), v * (0.3 + pan * 0.7)];
  });
  writeWav(path.join(out, 'whoosh.wav'), l, r);
}
// Tick: a short, bright click for pointer taps.
{
  const [l, r] = sfx(0.08, (t) => {
    const v = (Math.sin(TAU * 2600 * t) * 0.6 + Math.sin(TAU * 5200 * t) * 0.2) * Math.exp(-t * 90);
    return [v, v];
  });
  writeWav(path.join(out, 'tick.wav'), l, r);
}
// Pop: a soft rising blip for callouts appearing.
{
  const [l, r] = sfx(0.18, (t) => {
    const f = 520 + 380 * Math.min(1, t / 0.06);
    const v = Math.sin(TAU * f * t) * Math.exp(-t * 26) * Math.min(1, t * 300);
    return [v, v];
  });
  writeWav(path.join(out, 'pop.wav'), l, r);
}
// Riser: noise plus a rising tone, for the reveal of the product.
{
  const dur = 2.2;
  const raw = lowpass(Array.from({ length: Math.floor(dur * SR) }, noise), 3000);
  let phase = 0;
  const [l, r] = sfx(dur, (t, i) => {
    const p = t / dur;
    const f = 220 * 2 ** (p * 2);
    phase += (TAU * f) / SR;
    const env = p ** 2.2 * (1 - smooth((p - 0.95) / 0.05));
    const v = (raw[i] * 0.6 + Math.sin(phase) * 0.35) * env;
    return [v, v];
  });
  writeWav(path.join(out, 'riser.wav'), l, r);
}
// Hit: a deep, soft impact with a shimmer, for the logo.
{
  const shimmer = [76, 79, 83, 88].map(midi);
  const [l, r] = sfx(3.2, (t) => {
    const body = Math.sin(TAU * 55 * t * (1 + 0.6 * Math.exp(-t * 8))) * Math.exp(-t * 1.6);
    const sh = shimmer.reduce((a, f, k) => a + Math.sin(TAU * f * t + k) * Math.exp(-t * (1.2 + k * 0.3)), 0) * 0.12;
    const attack = Math.min(1, t * 200);
    return [(body * 0.9 + sh) * attack, (body * 0.9 + sh * 1.1) * attack];
  });
  writeWav(path.join(out, 'hit.wav'), l, r);
}

// Reverb, a touch of high cut, loudness normalisation; MP3 for the score.
execFileSync('ffmpeg', [
  '-hide_banner', '-loglevel', 'error', '-y', '-i', path.join(tmp, 'score.wav'),
  '-af', 'aecho=0.8:0.75:70|140|260|410:0.35|0.27|0.2|0.12,lowpass=f=7000,loudnorm=I=-18:TP=-2:LRA=9',
  '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '192k', path.join(out, 'score.mp3'),
]);
fs.rmSync(tmp, { recursive: true, force: true });
for (const f of fs.readdirSync(out)) console.log(`  ${f} ${(fs.statSync(path.join(out, f)).size / 1024).toFixed(0)} KB`);
