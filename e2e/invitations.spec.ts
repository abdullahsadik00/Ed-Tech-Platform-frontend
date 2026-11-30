import { expect, test, type Browser, type Page } from '@playwright/test';
import { PASSWORD, apiSignUp, emailLink, login, newAdmin, switchOrg, uniqueEmail, watchErrors, type ApiUser, newUserContext } from './support/helpers';

// Email invitations: an owner invites someone without an account; only the invited
// address can accept; the link is single use; the audit log records it.

test.describe.configure({ mode: 'serial' });

const errors: string[] = [];
const stamp = uniqueEmail('x').split('@')[0].split('.')[1];
const orgName = `Gamma Academy ${stamp}`;
const newbie = uniqueEmail('newbie');
let admin: ApiUser, owner: ApiUser, someoneElse: ApiUser;
let ownerPage: Page, invitee: Page;
let link: string;

async function pageFor(browser: Browser, label: string) {
  return watchErrors(await (await newUserContext(browser)).newPage(), errors, label);
}

test.beforeAll(async () => {
  [admin, owner, someoneElse] = await Promise.all([newAdmin(), apiSignUp('Owner'), apiSignUp('Someone')]);
  const created = await admin.api.post('/api/admin/organizations', {
    data: { name: orgName, slug: `gamma-${stamp}`, type: 'SCHOOL', ownerEmail: owner.email },
  });
  expect(created.status(), await created.text()).toBe(201);
});

test('the owner invites by email and sees it under pending invitations', async ({ browser }) => {
  ownerPage = await pageFor(browser, 'owner');
  await login(ownerPage, owner.email);
  await ownerPage.waitForURL(/\/student/);
  await switchOrg(ownerPage, orgName);
  await ownerPage.waitForURL(/\/teacher/);
  await ownerPage.getByRole('link', { name: 'Members' }).click();
  await ownerPage.fill('#invite-email', newbie);
  await ownerPage.selectOption('#invite-role', 'TEACHER');
  await ownerPage.getByRole('button', { name: 'Send invitation' }).click();
  await expect(ownerPage.locator('[data-testid="pending-invitations"] li', { hasText: newbie })).toBeVisible();
  link = await emailLink(newbie, '/invite');
});

test('another signed-in account is told to switch accounts and cannot accept', async ({ browser }) => {
  const other = await pageFor(browser, 'other');
  await login(other, someoneElse.email);
  await other.waitForURL(/\/student/);
  await other.goto(link);
  await expect(other.getByText(/Sign in with .* to accept this invitation/)).toBeVisible();
  await expect(other.getByRole('button', { name: /^Join / })).toHaveCount(0);
});

test('the preview shows the organisation and role without signing in, and drops the token from the URL', async ({ browser }) => {
  invitee = await pageFor(browser, 'invitee');
  await invitee.goto(link);
  await expect(invitee.getByRole('heading', { name: `Join ${orgName}` })).toBeVisible();
  await expect(invitee.getByText('as a teacher')).toHaveCount(1);
  expect(invitee.url()).not.toContain('token=');
});

test('the invitee signs up with the pre-filled email, joins, and is switched into the org', async () => {
  await invitee.getByRole('link', { name: /Create an account with/ }).click();
  await invitee.waitForURL(/\/signup/);
  await expect(invitee.locator('#email')).toHaveValue(newbie);
  await invitee.fill('#firstName', 'Nia');
  await invitee.fill('#lastName', 'Newbie');
  await invitee.fill('#password', PASSWORD);
  await invitee.check('#acceptTerms');
  await invitee.getByRole('button', { name: 'Create account' }).click();
  await invitee.waitForURL(/\/invite/);
  await invitee.getByRole('button', { name: `Join ${orgName}` }).click();
  await invitee.waitForURL(/\/teacher/);
  expect(await invitee.evaluate(() => localStorage.getItem('active-org'))).toContain(orgName);
});

test('the catalog says which organisation it shows, and the header offers the dashboard', async () => {
  await invitee.goto('/courses');
  await expect(invitee.getByText(`Showing ${orgName}`, { exact: false })).toBeVisible();
  await expect(invitee.getByRole('link', { name: 'Dashboard', exact: true })).toHaveCount(1);
  await expect(invitee.getByRole('link', { name: 'Login', exact: true })).toHaveCount(0);
});

test('the link is single use, and the owner sees a member instead of a pending invitation', async ({ playwright }) => {
  const anon = await playwright.request.newContext({ baseURL: process.env.E2E_BASE_URL });
  const again = await anon.get(`/api/invitations/preview?token=${new URL(link).searchParams.get('token')}`);
  expect(again.status()).toBe(404);
  await ownerPage.reload();
  await expect(ownerPage.locator('ul.divide-y > li', { hasText: newbie })).toBeVisible();
  await expect(ownerPage.locator('[data-testid="pending-invitations"] li', { hasText: newbie })).toHaveCount(0);
});

test('the audit log records the invitation and its acceptance', async () => {
  const audit = await (await admin.api.get('/api/admin/audit-logs?limit=50')).json();
  const actions = audit.data.items.map((e: { action: string }) => e.action);
  expect(actions).toEqual(expect.arrayContaining(['invitation.created', 'invitation.accepted']));
});

test('no page errors or CSP violations', () => {
  expect(errors).toEqual([]);
});
