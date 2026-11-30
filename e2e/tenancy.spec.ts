import { expect, test, type Browser, type Page } from '@playwright/test';
import { apiSignUp, login, newAdmin, switchOrg, uniqueEmail, watchErrors, type ApiUser, newUserContext } from './support/helpers';

// Multi-tenancy: an admin creates an organisation, its owner adds members, a teacher
// publishes a private course, and isolation holds for members, the marketplace,
// outsiders and revoked members.

test.describe.configure({ mode: 'serial' });

const errors: string[] = [];
const stamp = uniqueEmail('x').split('@')[0].split('.')[1];
const orgName = `Alpha School ${stamp}`;
const courseTitle = `Private Org Course ${stamp}`;
let owner: ApiUser, teacher: ApiUser, learner: ApiUser, outsider: ApiUser;
let ownerPage: Page, teacherPage: Page, learnerPage: Page;
let courseId: number;
let orgId: number;

async function signedIn(browser: Browser, user: ApiUser, label: string) {
  const page = watchErrors(await (await newUserContext(browser)).newPage(), errors, label);
  await login(page, user.email);
  await page.waitForURL(/\/(student|teacher|admin)/);
  return page;
}

test.beforeAll(async () => {
  [owner, teacher, learner, outsider] = await Promise.all(['Owner', 'Teacher', 'Learner', 'Outsider'].map((n) => apiSignUp(n)));
});

test('a platform admin creates an organisation, without getting access to it', async ({ browser }) => {
  const admin = await newAdmin();
  const page = await signedIn(browser, admin, 'admin');
  await page.goto('/admin/organizations');
  await page.fill('#org-name', orgName);
  await page.fill('#org-slug', `alpha-${stamp}`);
  await page.fill('#org-owner', owner.email);
  await page.getByRole('button', { name: 'Create organization' }).click();
  await expect(page.getByText(`/alpha-${stamp}`)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Switch organization' })).toHaveCount(0);
});

test('the owner switches into the organisation and adds a teacher and a learner', async ({ browser }) => {
  ownerPage = await signedIn(browser, owner, 'owner');
  await switchOrg(ownerPage, orgName);
  await ownerPage.waitForURL(/\/teacher/);
  await ownerPage.getByRole('link', { name: 'Members' }).click();
  for (const [who, role] of [[teacher.email, 'TEACHER'], [learner.email, 'LEARNER']] as const) {
    await ownerPage.fill('#member-email', who);
    await ownerPage.selectOption('#member-role', role);
    await ownerPage.getByRole('button', { name: 'Add member' }).click();
    await expect(ownerPage.locator('ul.divide-y > li', { hasText: who })).toBeVisible();
  }
});

test('the org teacher creates and publishes a course inside the organisation', async ({ browser }) => {
  teacherPage = await signedIn(browser, teacher, 'teacher');
  await switchOrg(teacherPage, orgName);
  await teacherPage.waitForURL(/\/teacher/);
  await teacherPage.goto('/teacher/courses/new');
  await teacherPage.getByLabel('Course title').fill(courseTitle);
  await teacherPage.getByLabel('Full description').fill('Only for Alpha School members.');
  await teacherPage.getByLabel('Thumbnail URL').fill('https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg');
  await teacherPage.getByLabel('Estimated duration (minutes)').fill('5');
  await teacherPage.getByRole('button', { name: /Create course/ }).click();
  await teacherPage.waitForURL(/\/teacher\/courses\/\d+\/edit/);
  courseId = Number(teacherPage.url().match(/courses\/(\d+)\/edit/)![1]);
  await teacherPage.getByRole('button', { name: 'Add section' }).click();
  await teacherPage.getByLabel('Section title').fill('Week 1');
  await teacherPage.getByLabel('Section title').press('Enter');
  await teacherPage.getByRole('button', { name: 'Add lesson' }).click();
  await teacherPage.getByLabel('Lesson title').fill('Welcome');
  await teacherPage.getByLabel('Video URL').fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  await teacherPage.getByLabel('Duration in minutes').fill('3');
  await teacherPage.getByRole('button', { name: 'Add lesson' }).last().click();
  await expect(teacherPage.getByTestId('lesson')).toHaveCount(1);
  await teacherPage.getByRole('button', { name: 'Publish course' }).click();
  await expect(teacherPage.getByText('Course published!')).toBeVisible();
});

test('the course is not in the marketplace catalog', async ({ browser }) => {
  learnerPage = await signedIn(browser, learner, 'learner');
  const catalog = learnerPage.waitForResponse((r) => new URL(r.url()).pathname === '/api/courses' && r.ok());
  await learnerPage.goto('/courses');
  const listed = (await (await catalog).json()).data.courses.map((c: { title: string }) => c.title);
  expect(listed).not.toContain(courseTitle);
  await expect(learnerPage.getByText(courseTitle)).toHaveCount(0);
});

test('inside the organisation the learner sees it, enrols and the lesson plays', async () => {
  await learnerPage.goto('/student');
  await switchOrg(learnerPage, orgName);
  await learnerPage.waitForURL(/\/student/);
  await learnerPage.goto('/courses');
  await expect(learnerPage.getByText(courseTitle)).toBeVisible();
  await learnerPage.goto(`/courses/${courseId}`);
  await learnerPage.getByRole('button', { name: 'Enroll for Free' }).click();
  await learnerPage.waitForURL(new RegExp(`/learn/${courseId}`));
  await expect(learnerPage.locator('iframe')).toBeVisible();
});

test('back in the marketplace, the same learner gets "not found"', async () => {
  await learnerPage.goto('/student');
  await switchOrg(learnerPage, 'Marketplace');
  await learnerPage.goto(`/courses/${courseId}`);
  await expect(learnerPage.getByText('Course not found')).toBeVisible();
});

test('an outsider has no switcher and gets 404, even with a forged X-Org-Id', async ({ browser }) => {
  const page = await signedIn(browser, outsider, 'outsider');
  await expect(page.getByRole('button', { name: 'Switch organization' })).toHaveCount(0);
  const mine = await learner.api.get('/api/organizations/mine');
  orgId = (await mine.json()).data[0].organization.id;
  expect((await outsider.api.get(`/api/courses/${courseId}`, { headers: { 'X-Org-Id': String(orgId) } })).status()).toBe(404);
  expect((await outsider.api.get(`/api/courses/${courseId}`)).status()).toBe(404);
});

test('a removed member is moved back to the marketplace with a clear message', async () => {
  await learnerPage.goto('/student');
  await switchOrg(learnerPage, orgName);
  await learnerPage.waitForURL(/\/student/);
  await ownerPage.reload();
  const row = ownerPage.locator('ul.divide-y > li', { hasText: learner.email });
  ownerPage.once('dialog', (d) => d.accept());
  await row.getByRole('button', { name: 'Remove' }).click();
  await expect(ownerPage.getByText('Member removed.')).toBeVisible();
  await learnerPage.goto('/student/courses');
  await expect(learnerPage.getByText('You no longer have access to that organization.')).toBeVisible();
  const stored = await learnerPage.evaluate(() => localStorage.getItem('active-org'));
  expect(stored ?? '').not.toContain(`"id":${orgId}`);
});

test('no page errors or CSP violations', () => {
  expect(errors).toEqual([]);
});
