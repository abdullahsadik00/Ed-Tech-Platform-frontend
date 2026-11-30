import fs from 'node:fs';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { PASSWORD, apiSignUp, login, newAdmin, watchErrors, type ApiUser, newUserContext } from './support/helpers';

// Settings: a real Profile tab, the Privacy tab (download my data, delete my account),
// and the hidden tabs that used to look real but saved nothing (SEC-17, BUG-09).

test.describe.configure({ mode: 'serial' });

const errors: string[] = [];
let me: ApiUser;
let ctx: BrowserContext;
let page: Page;

test.beforeAll(async ({ browser }) => {
  me = await apiSignUp('Priya');
  ctx = await newUserContext(browser, { acceptDownloads: true });
  page = watchErrors(await ctx.newPage(), errors);
  await login(page, me.email);
  await page.waitForURL(/\/student/);
});
test.afterAll(() => ctx.close());

test('Settings shows only tabs that work: Profile, Update Password and Privacy', async () => {
  await page.goto('/student/settings');
  const nav = page.locator('nav').filter({ has: page.getByRole('button', { name: 'Privacy' }) });
  await expect(nav.getByRole('button')).toHaveText(['Profile', 'Update Password', 'Privacy']);
  for (const gone of ['Address', 'Payment Methods', 'Notifications', 'Bank Information']) {
    await expect(nav.getByRole('button', { name: gone, exact: true })).toHaveCount(0);
  }
});

test('the profile saves to the account and survives a reload', async () => {
  await expect(page.getByLabel('First name')).toHaveValue('Priya');
  await page.getByLabel('First name').fill('Priyanka');
  await page.getByLabel(/^Bio/).fill('Maths teacher in Pune.');
  await page.getByLabel(/^Profile picture link/).fill('https://images.example.com/priyanka.png');
  const saved = page.waitForRequest((r) => r.url().endsWith('/api/account/profile') && r.method() === 'PATCH');
  await page.getByRole('button', { name: 'Save profile' }).click();
  // Only what changed is sent.
  expect((await saved).postDataJSON()).toEqual({
    firstName: 'Priyanka',
    bio: 'Maths teacher in Pune.',
    avatar: 'https://images.example.com/priyanka.png',
  });
  await expect(page.getByText('Profile saved')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('First name')).toHaveValue('Priyanka');
  await expect(page.getByLabel(/^Bio/)).toHaveValue('Maths teacher in Pune.');
});

test('a non-https picture link is refused with a clear message', async () => {
  await page.getByLabel(/^Profile picture link/).fill('http://insecure.example.com/me.png');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
});

test('"Download my data" saves a JSON file with the account in it', async () => {
  await page.reload();
  await page.getByRole('button', { name: 'Privacy' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download my data' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^edtech-account-\d{4}-\d{2}-\d{2}\.json$/);
  const data = JSON.parse(fs.readFileSync((await file.path())!, 'utf8'));
  expect(data.account).toMatchObject({ email: me.email, firstName: 'Priyanka' });
  expect(JSON.stringify(data)).not.toContain('"password"');
});

test('deleting needs the password and the word DELETE', async () => {
  const button = page.getByRole('button', { name: 'Delete my account' });
  await expect(button).toBeDisabled();
  await page.getByLabel('Your password').fill('not-my-password-1');
  await page.getByLabel('Type DELETE to confirm').fill('DELETE');
  await button.click();
  await expect(page.getByRole('alert')).toContainText('Password is incorrect');
});

test('deleting the account signs out, removes the person and frees the email', async () => {
  await page.getByLabel('Your password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Delete my account' }).click();
  await page.waitForURL((url) => url.pathname === '/');
  await expect(page.getByText('Your account has been deleted')).toBeVisible();

  // The old session no longer works and the password no longer signs in.
  const me2 = await ctx.request.get('/api/auth/me');
  expect(me2.status()).toBe(401);
  await login(page, me.email);
  await expect(page.getByText(/invalid email or password/i)).toBeVisible();

  // The deletion is audited, by id only: the email appears nowhere in the log.
  const admin = await newAdmin();
  const audit = await (await admin.api.get('/api/admin/audit-logs?limit=50')).json();
  expect(audit.data.items.map((e: { action: string }) => e.action)).toContain('account.deleted');
  expect(JSON.stringify(audit)).not.toContain(me.email);

  // The address can be used again.
  await apiSignUp('Priya', me.email);
});

test('no page errors or CSP violations', () => {
  expect(errors).toEqual([]);
});
