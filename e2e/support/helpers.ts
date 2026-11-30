import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { expect, request, type APIRequestContext, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { LEGAL_VERSION } from '../../src/config/legal';

export const FE = process.env.E2E_BASE_URL ?? 'http://localhost:4180';
export const PASSWORD = 'correct-horse-battery-1';
/** Signup records which version of the terms was accepted. */
export const TERMS_VERSION = LEGAL_VERSION;

let counter = 0;
const runId = Date.now().toString(36);
/** A lowercase address no other test or earlier run has used. */
export const uniqueEmail = (name: string) => `${name.toLowerCase()}.${runId}${(counter++).toString(36)}@example.com`;

// Each simulated user calls the API from its own address, so per-IP limits behave
// as they would for real, separate people.
let ipCounter = 0;
const nextIp = () => `10.${70 + (Date.now() % 50)}.${Math.floor(ipCounter / 250) % 250}.${(ipCounter++ % 250) + 1}`;

export type ApiUser = { email: string; api: APIRequestContext };

/**
 * A browser context for one simulated person. Its API calls carry their own client
 * address (via X-Forwarded-For, which the test server passes on), so the backend's
 * per-IP limits see separate people, as in production, instead of one shared 127.0.0.1.
 */
export async function newUserContext(browser: Browser, options: Parameters<Browser['newContext']>[0] = {}): Promise<BrowserContext> {
  const ctx = await browser.newContext(options);
  const ip = nextIp();
  await ctx.route(`${FE}/api/**`, (route) => route.continue({ headers: { ...route.request().headers(), 'x-forwarded-for': ip } }));
  return ctx;
}

async function apiContext() {
  return request.newContext({ baseURL: FE, extraHTTPHeaders: { Origin: FE, 'X-Forwarded-For': nextIp() } });
}

/** Signs up through the public API. The returned context holds that user's session cookies. */
export async function apiSignUp(firstName = 'Test', email = uniqueEmail(firstName)): Promise<ApiUser> {
  const api = await apiContext();
  const res = await api.post('/api/auth/signup', { data: { firstName, lastName: 'Tester', email, password: PASSWORD, acceptTerms: true, termsVersion: TERMS_VERSION } });
  expect(res.status(), await res.text()).toBe(201);
  return { email, api };
}

/** A fresh API session for an existing account (for example after its role changed). */
export async function apiLogin(email: string, password = PASSWORD): Promise<ApiUser> {
  const api = await apiContext();
  const res = await api.post('/api/auth/login', { data: { email, password } });
  expect(res.status(), await res.text()).toBe(200);
  return { email, api };
}

/** Makes an account a platform admin with the backend's own `admin:grant` script. */
export function grantAdmin(email: string) {
  execFileSync('npm', ['run', '-s', 'admin:grant', '--', email], { cwd: process.env.BACKEND_DIR, env: process.env, stdio: 'pipe' });
}

/** A new platform admin, signed in through the API. */
export async function newAdmin(): Promise<ApiUser> {
  const { email } = await apiSignUp('Admin');
  grantAdmin(email);
  return apiLogin(email);
}

/** Turns a user into an instructor the way production does: they apply, an admin approves. */
export async function makeInstructor(user: ApiUser, admin?: ApiUser): Promise<ApiUser> {
  const applied = await user.api.post('/api/instructor-applications', {
    data: { motivation: 'I have taught this subject for years and want to publish courses here.' },
  });
  expect(applied.status(), await applied.text()).toBe(201);
  const reviewer = admin ?? (await newAdmin());
  const id = (await applied.json()).data.id;
  const approved = await reviewer.api.post(`/api/admin/instructor-applications/${id}/approve`, { data: {} });
  expect(approved.status(), await approved.text()).toBe(200);
  return apiLogin(user.email);
}

/** Signs in through the login page. */
export async function login(page: Page, email: string, password = PASSWORD) {
  await page.goto('/login');
  await page.fill('#email', email);
  await page.fill('#password', password);
  await page.getByRole('button', { name: 'Sign In' }).click();
}

/** Logs out from the account menu (waiting for toasts that could cover it). */
export async function logout(page: Page) {
  await page.mouse.move(0, 300);
  await page.locator('[data-sonner-toast]').first().waitFor({ state: 'detached', timeout: 15_000 }).catch(() => undefined);
  await page.getByRole('button', { name: 'Account menu' }).click();
  await page.getByRole('menuitem', { name: 'Log out' }).click();
  await page.waitForURL(/\/login/);
}

export async function switchOrg(page: Page, label: string | RegExp) {
  await page.getByRole('button', { name: 'Switch organization' }).click();
  await page.getByRole('menuitem', { name: label }).click();
}

/**
 * The latest link of the form `${FE}${path}?token=…` emailed to `to`. The backend's
 * dev mailer prints each email to its log; the e2e runner saves that log.
 */
export async function emailLink(to: string, path: string): Promise<string> {
  const pattern = new RegExp(`${FE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${path}\\?token=[A-Za-z0-9_%-]+`);
  let link: string | undefined;
  await expect
    .poll(() => {
      const blocks = fs.readFileSync(process.env.E2E_BACKEND_LOG!, 'utf8').split('[dev email]');
      const block = blocks.reverse().find((b) => b.includes(`to=${to.toLowerCase()}`) && pattern.test(b));
      link = block?.match(pattern)?.[0];
      return link;
    }, { message: `email with ${path} link to ${to}`, timeout: 10_000 })
    .toBeTruthy();
  return link!;
}

/**
 * Records uncaught page errors and Content-Security-Policy violations on a page.
 * Every spec ends by asserting the list is empty.
 */
export function watchErrors(page: Page, errors: string[], label = 'page') {
  page.on('pageerror', (e) => errors.push(`${label}: ${e.message}`));
  page.on('console', (m) => {
    if (/Content Security Policy/i.test(m.text())) errors.push(`${label} CSP: ${m.text()}`);
  });
  return page;
}

/** Creates a published course with one section and the given YouTube lessons, as `author`. */
export async function publishedCourse(author: ApiUser, opts: { title?: string; orgId?: number; lessons?: string[] } = {}) {
  const headers = opts.orgId ? { 'X-Org-Id': String(opts.orgId) } : undefined;
  const post = async (url: string, data: unknown) => {
    const res = await author.api.post(url, { data, headers });
    expect(res.status(), await res.text()).toBe(201);
    return (await res.json()).data;
  };
  const course = await post('/api/courses', {
    title: opts.title ?? 'Test course',
    description: 'A course created by the end-to-end tests.',
    thumbnail: 'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    price: 0,
    level: 'BEGINNER',
    duration: 10,
  });
  const section = await post(`/api/courses/${course.id}/sections`, { title: 'Week 1', order: 0 });
  for (const [order, title] of (opts.lessons ?? ['Welcome']).entries()) {
    await post(`/api/sections/${section.id}/subsections`, { title, content: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', duration: 3, order });
  }
  const pub = await author.api.put(`/api/courses/${course.id}/publish`, { data: {}, headers });
  expect(pub.status(), await pub.text()).toBe(200);
  return { courseId: course.id as number, sectionId: section.id as number };
}
