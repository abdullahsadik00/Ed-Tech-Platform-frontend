import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import {
  PASSWORD, apiLogin, apiSignUp, emailLink, grantAdmin, login, logout, makeInstructor, publishedCourse, uniqueEmail, watchErrors, newUserContext } from './support/helpers';

// Identity: headers, cookie sessions, sign-up with an instructor application, email
// verification, silent refresh, password change and reset, logout revocation, admin
// approval, the player under the CSP, and role-aware redirects.

test.describe.configure({ mode: 'serial' });

const errors: string[] = [];
const applicant = uniqueEmail('applicant');
let learnerEmail = '';
let ctx: BrowserContext;
let page: Page;

test.beforeAll(async ({ browser }) => {
  ctx = await newUserContext(browser);
  page = watchErrors(await ctx.newPage(), errors);
});
test.afterAll(() => ctx.close());

test('the SPA sends CSP, HSTS, nosniff, frame and referrer headers', async () => {
  const res = await page.goto('/');
  const h = res!.headers();
  expect(h['content-security-policy']).toMatch(/frame-ancestors 'none'/);
  expect(h['strict-transport-security']).toBeTruthy();
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['x-frame-options']).toBe('DENY');
  expect(h['referrer-policy']).toBeTruthy();
});

test('an old JWT left in localStorage is removed on load', async () => {
  await page.evaluate(() =>
    localStorage.setItem('auth-storage', JSON.stringify({ state: { user: null, isAuthenticated: true, token: 'OLD.JWT.TOKEN' }, version: 0 }))
  );
  await page.goto('/courses');
  await expect.poll(() => page.evaluate(() => localStorage.getItem('auth-storage') ?? '')).not.toContain('OLD.JWT.TOKEN');
});

test('signing up with "Teach too" creates a student with a pending application', async () => {
  await page.goto('/signup');
  await page.fill('#firstName', 'Asha');
  await page.fill('#lastName', 'Teacher');
  await page.fill('#email', applicant);
  await page.fill('#password', PASSWORD);
  await page.getByRole('button', { name: 'Teach too' }).click();
  await page.check('#acceptTerms');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.waitForURL(/\/student\/teach/);
  await expect(page.getByText('Your application is under review')).toBeVisible();
});

test('the session lives in httpOnly cookies; nothing in JS-readable storage', async () => {
  const cookies = await ctx.cookies();
  const access = cookies.find((c) => c.name === 'access_token');
  const refresh = cookies.find((c) => c.name === 'refresh_token');
  expect(access?.httpOnly).toBe(true);
  expect(refresh?.httpOnly).toBe(true);
  expect(refresh?.path).toBe('/api/auth');
  expect(await page.evaluate(() => document.cookie)).not.toContain('access_token');
  expect(await page.evaluate(() => localStorage.getItem('auth-storage') ?? '')).not.toMatch(/token/i);
});

test('the emailed verification link confirms the address and leaves the URL', async () => {
  await expect(page.getByText('Please confirm your email address.')).toBeVisible();
  await page.goto(await emailLink(applicant, '/verify-email'));
  await expect(page.getByText('Your email address is confirmed')).toBeVisible();
  expect(page.url()).not.toContain('token=');
});

test('a student is kept out of /teacher and sent to their own area', async () => {
  await page.goto('/teacher');
  await page.waitForURL(/\/student/);
});

test('an expired access cookie is renewed silently from the refresh cookie', async () => {
  await ctx.clearCookies({ name: 'access_token' });
  await page.goto('/student/courses');
  await expect.poll(async () => (await ctx.cookies()).some((c) => c.name === 'access_token')).toBe(true);
  expect(page.url()).toContain('/student/courses');
});

test('Settings > Update Password changes the password', async () => {
  await page.goto('/student/settings');
  await page.getByRole('button', { name: 'Update Password' }).first().click();
  await page.fill('#currentPassword', PASSWORD);
  await page.fill('#newPassword', PASSWORD + 'x');
  await page.fill('#confirmPassword', PASSWORD + 'x');
  await page.locator('form').getByRole('button', { name: 'Update Password' }).click();
  await expect(page.getByText('Password updated')).toBeVisible();
});

test('logging out revokes the session on the server', async () => {
  const before = (await ctx.cookies()).find((c) => c.name === 'access_token')!.value;
  await logout(page);
  const replay = await ctx.request.get('/api/auth/me', { headers: { Cookie: `access_token=${before}` } });
  expect(replay.status()).toBe(401);
});

test('an admin approves the application from the review queue', async () => {
  const { email: admin } = await apiSignUp('Ada');
  grantAdmin(admin);
  await login(page, admin);
  await page.waitForURL(/\/admin/);
  await page.locator('li', { hasText: applicant }).getByRole('button', { name: 'Approve' }).click();
  await expect(page.getByText('can now create courses')).toBeVisible();
  await logout(page);
});

test('the approved applicant signs in with the changed password and lands on /teacher', async () => {
  await login(page, applicant, PASSWORD + 'x');
  await page.waitForURL(/\/teacher/);
  await logout(page);
});

test('forgot password: the reset link sets a new password', async () => {
  await page.goto('/forgot-password');
  await page.fill('#email', applicant);
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.getByText(/we[’']ve emailed a reset link/)).toBeVisible();
  await page.goto(await emailLink(applicant, '/reset-password'));
  await page.locator('#password').waitFor();
  expect(page.url()).not.toContain('token=');
  await page.fill('#password', 'reset-password-123');
  await page.fill('#confirm', 'reset-password-123');
  await page.getByRole('button', { name: 'Reset password' }).click();
  await page.waitForURL(/\/login/);
  await login(page, applicant, 'reset-password-123');
  await page.waitForURL(/\/teacher/);
  await logout(page);
});

test('a learner enrols and the lesson plays as a youtube-nocookie embed under the CSP', async () => {
  const author = await makeInstructor(await apiSignUp('Author'));
  const { courseId } = await publishedCourse(author, { title: 'CSP player course' });
  const learner = await apiSignUp('Learner');
  await login(page, learner.email);
  await page.waitForURL(/\/student/);
  await page.goto(`/courses/${courseId}`);
  await page.getByRole('button', { name: /Enroll for Free|Continue Learning/ }).click();
  await page.waitForURL(/\/learn\//);
  await expect(page.locator('iframe')).toHaveAttribute('src', /^https:\/\/www\.youtube-nocookie\.com\/embed\//);
  await page.goto('/student'); // the full-screen player has no account menu
  await logout(page);
  learnerEmail = learner.email; // used by the next test
});

test('a student is not sent into a remembered /teacher path after login', async () => {
  await page.goto('/teacher/courses');
  await page.waitForURL(/\/login/);
  await page.fill('#email', learnerEmail);
  await page.fill('#password', PASSWORD);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await page.waitForURL(/\/student$/);
});

test('after a reset, the previous password no longer signs in', async () => {
  await expect(apiLogin(applicant, PASSWORD + 'x')).rejects.toThrow();
});

test('no page errors or CSP violations', () => {
  expect(errors).toEqual([]);
});
