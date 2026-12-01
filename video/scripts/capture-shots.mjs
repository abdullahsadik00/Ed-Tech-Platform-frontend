// Captures the real app's screens for the overview film, at 2× (2560×1600), from the
// "Sharma Classes" demo centre (backend: npm run demo:centre).
//
//   DEMO_CENTRE_PASSWORD=… node scripts/capture-shots.mjs
//
// Needs the app running (default http://localhost:4180) and the frontend's Playwright
// install (../node_modules). Writes public/shots/*.png.
import { chromium } from '../../node_modules/@playwright/test/index.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'shots');
const BASE = process.env.E2E_BASE_URL ?? 'http://localhost:4180';
const PASSWORD = process.env.DEMO_CENTRE_PASSWORD;
if (!PASSWORD) {
  console.error('Set DEMO_CENTRE_PASSWORD.');
  process.exit(1);
}
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const shot = async (name) => {
  await page.mouse.move(0, 799);
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(out, `${name}.png`) });
  console.log(`  ${name}.png`);
};

async function signIn(email) {
  await page.goto(`${BASE}/login`);
  await page.fill('#email', email);
  await page.fill('#password', PASSWORD);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.waitForURL(/\/(student|teacher|admin)/);
}
async function signOut() {
  await page.goto(`${BASE}/student`);
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Log out' }).click();
  await page.waitForURL(/\/login/);
}

try {
  // Owner
  await signIn('owner.sharma-classes@example.com');
  await page.getByRole('button', { name: 'Switch organization' }).click();
  await page.getByRole('menuitem').first().waitFor();
  await shot('org-switcher');
  await page.getByRole('menuitem', { name: /Sharma Classes/ }).click();
  await page.waitForURL(/\/teacher/);
  await page.waitForLoadState('networkidle').catch(() => undefined);
  await shot('dashboard');

  await page.goto(`${BASE}/courses`);
  await page.getByText('Class 10 Maths: Batch A').first().waitFor();
  await shot('catalog');

  await page.goto(`${BASE}/teacher/members`);
  await page.locator('ul.divide-y > li').first().waitFor();
  await shot('members');

  const id = await page.evaluate(async () => {
    const raw = JSON.parse(localStorage.getItem('active-org') ?? '{}');
    const orgId = raw?.state?.active?.id;
    const res = await fetch('/api/courses/mine', { headers: { 'X-Org-Id': String(orgId) } });
    return (await res.json()).data.find((c) => c.title === 'Class 10 Maths: Batch A').id;
  });

  await page.goto(`${BASE}/teacher/courses/${id}/edit`);
  await page.getByTestId('lesson').first().waitFor();
  await shot('editor');

  await page.goto(`${BASE}/teacher/courses/${id}/learners`);
  await page.getByTestId('learners-table').waitFor();
  await shot('learners');
  await signOut();

  // Student
  await signIn('student03.sharma-classes@example.com');
  await page.getByRole('button', { name: 'Switch organization' }).click();
  await page.getByRole('menuitem', { name: /Sharma Classes/ }).click();
  await page.waitForLoadState('networkidle').catch(() => undefined);
  await page.goto(`${BASE}/learn/${id}`);
  await page.getByText('Linear equations').first().waitFor();
  await shot('player');
} finally {
  await browser.close();
}
