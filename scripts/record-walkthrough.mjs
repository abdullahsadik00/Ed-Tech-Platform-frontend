// Records the coaching-centre walkthrough video and the /coaching screenshots from
// the real app, running the "Sharma Classes" demo centre.
//
// Needs: the app running (e.g. `npm run e2e` servers, or prod-like server + backend),
// the demo centre created with a known password (backend: DEMO_CENTRE_PASSWORD=…
// APP_URL=… npm run demo:centre), and ffmpeg on PATH.
//
//   DEMO_CENTRE_PASSWORD=… npm run record:walkthrough
//
// Writes public/coaching/{members,editor,student,learners}-{1600,800}.webp,
// walkthrough.mp4 and walkthrough-poster.webp. Re-run whenever the UI changes.
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'public', 'coaching');
const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:4180';
const PASSWORD = process.env.DEMO_CENTRE_PASSWORD;
const OWNER = process.env.DEMO_OWNER_EMAIL ?? 'owner.sharma-classes@example.com';
const STUDENT = process.env.DEMO_STUDENT_EMAIL ?? 'student03.sharma-classes@example.com';
const COURSE = 'Class 10 Maths: Batch A';

if (!PASSWORD) {
  console.error('Set DEMO_CENTRE_PASSWORD to the demo centre password.');
  process.exit(1);
}
fs.mkdirSync(out, { recursive: true });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'walkthrough-'));
const ffmpeg = (...args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args]);

async function signIn(page, email) {
  await page.goto(`${BASE}/login`);
  await page.fill('#email', email);
  await page.fill('#password', PASSWORD);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.waitForURL(/\/(student|teacher|admin)/);
}

async function switchToCentre(page) {
  await page.getByRole('button', { name: 'Switch organization' }).click();
  await page.getByRole('menuitem', { name: /Sharma Classes/ }).click();
  await page.waitForLoadState('networkidle').catch(() => undefined);
}

/** The demo batch's id, read through the API as the signed-in owner. */
async function courseId(page) {
  return page.evaluate(async (title) => {
    const org = JSON.parse(localStorage.getItem('active-org') ?? '{}');
    const id = org?.state?.active?.id ?? org?.active?.id;
    const res = await fetch('/api/courses/mine', { headers: { 'X-Org-Id': String(id) } });
    const body = await res.json();
    return body.data.find((c) => c.title === title).id;
  }, COURSE);
}

async function signOut(page) {
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Log out' }).click();
  await page.waitForURL(/\/login/);
}

async function screenshot(page, name) {
  await page.waitForTimeout(600);
  const png = path.join(tmp, `${name}.png`);
  await page.screenshot({ path: png });
  ffmpeg('-i', png, '-c:v', 'libwebp', '-quality', '82', path.join(out, `${name}-1600.webp`));
  ffmpeg('-i', png, '-vf', 'scale=800:-1', '-c:v', 'libwebp', '-quality', '80', path.join(out, `${name}-800.webp`));
  console.log(`  ${name}-1600.webp, ${name}-800.webp`);
}

// The same tour twice: once for clean screenshots, once on video with captions.
async function tour(page, { shoot, caption }) {
  await signIn(page, OWNER);
  await switchToCentre(page);
  const id = await courseId(page);

  await page.goto(`${BASE}/teacher/members`);
  await page.locator('ul.divide-y > li').first().waitFor();
  await caption('Sharma Classes, a coaching centre. Every teacher and student is invited by email.', 9000);
  await shoot('members');

  await page.goto(`${BASE}/teacher/courses/${id}/edit`);
  await page.getByTestId('lesson').first().waitFor();
  await caption('Each batch is a course, organised week by week. Teachers add video or notes links.', 10000);
  await shoot('editor');

  await page.goto(`${BASE}/teacher/courses/${id}/learners`);
  await page.getByTestId('learners-table').waitFor();
  await caption('The Learners table: every student, their progress, and a tick for each finished lesson.', 12000);
  await caption('No more asking on WhatsApp. You can see who is falling behind before the test.', 10000);
  await shoot('learners');

  await signOut(page);
  await signIn(page, STUDENT);
  await switchToCentre(page);
  await page.goto(`${BASE}/learn/${id}`);
  await page.getByText('Linear equations').first().waitFor();
  await caption('Students open the same batch on their phone or laptop and go lesson by lesson.', 10000);
  await shoot('student');
}

const browser = await chromium.launch();
try {
  // Pass 1: screenshots at 1600×1000 (1280×800 at 1.25×), no captions.
  console.log('Screenshots:');
  const shotsCtx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.25 });
  const shotsPage = await shotsCtx.newPage();
  await tour(shotsPage, { shoot: (n) => screenshot(shotsPage, n), caption: async () => undefined });
  await shotsCtx.close();

  // Pass 2: video at 1280×800 with on-screen captions.
  console.log('Video:');
  const videoCtx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: tmp, size: { width: 1280, height: 800 } },
  });
  const page = await videoCtx.newPage();
  const caption = async (text, ms) => {
    await page.evaluate((t) => {
      let el = document.getElementById('walkthrough-caption');
      if (!el) {
        el = document.createElement('div');
        el.id = 'walkthrough-caption';
        el.setAttribute('style', 'position:fixed;left:50%;bottom:32px;transform:translateX(-50%);z-index:99999;max-width:900px;padding:14px 22px;border-radius:12px;background:rgba(17,24,39,.92);color:#fff;font:600 22px/1.35 system-ui,sans-serif;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.35)');
        document.body.appendChild(el);
      }
      el.textContent = t;
    }, text);
    await page.waitForTimeout(ms);
  };
  await page.goto(`${BASE}/coaching`);
  await caption('Running coaching batches on WhatsApp? Here is a quick look at EdTech.', 7000);
  await tour(page, { shoot: async () => undefined, caption });
  await page.goto(`${BASE}/coaching#pilot`);
  await caption('Free 4-week pilot: I set up your centre and your first batch. You bring the students.', 9000);
  const raw = await page.video().path();
  await videoCtx.close();

  const mp4 = path.join(out, 'walkthrough.mp4');
  ffmpeg('-i', raw, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '30', '-preset', 'slow', '-movflags', '+faststart', '-an', mp4);
  const seconds = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4]).toString());
  // Poster: a frame from the Learners table (just past the middle), the most telling moment.
  ffmpeg('-ss', String(Math.round(seconds * 0.55)), '-i', mp4, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '80', path.join(out, 'walkthrough-poster.webp'));
  console.log(`  walkthrough.mp4 (${seconds.toFixed(0)} s, ${(fs.statSync(mp4).size / 1e6).toFixed(1)} MB), walkthrough-poster.webp`);
} finally {
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}
