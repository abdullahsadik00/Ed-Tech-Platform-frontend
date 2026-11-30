import { expect, test, type BrowserContext, type Page, type Request } from '@playwright/test';
import { apiSignUp, login, makeInstructor, watchErrors, type ApiUser, newUserContext } from './support/helpers';

// Course editor (BUG-11): create, edit details, rename sections, edit lessons and
// make them free, reorder sections and lessons; with keyboard, mobile and stale-list cases.

test.describe.configure({ mode: 'serial' });

const errors: string[] = [];
const puts: { url: string; body: unknown }[] = [];
let teacher: ApiUser;
let ctx: BrowserContext;
let page: Page;
let courseId: number;

const lessonTitles = () => page.getByTestId('lesson').locator('span.flex-1').allTextContents();
const sectionTitles = () => page.getByTestId('section').locator('span.font-medium').allTextContents();

test.beforeAll(async ({ browser }) => {
  teacher = await makeInstructor(await apiSignUp('Edith'));
  ctx = await newUserContext(browser);
  page = watchErrors(await ctx.newPage(), errors);
  page.on('request', (r: Request) => {
    if (r.method() === 'PUT') puts.push({ url: new URL(r.url()).pathname, body: r.postDataJSON() });
  });
  await login(page, teacher.email);
  await page.waitForURL(/\/teacher/);
});
test.afterAll(() => ctx.close());

test('creating a course through the shared details form works', async () => {
  await page.goto('/teacher/courses/new');
  await page.getByLabel('Course title').fill('Intro to Fractions');
  await page.getByLabel('Full description').fill('Halves, quarters and how to add them together.');
  await page.getByLabel('Thumbnail URL').fill('https://images.example.com/fractions.jpg');
  await page.getByLabel('Price (₹)').fill('499');
  await page.getByLabel('Estimated duration (minutes)').fill('60');
  await page.getByRole('button', { name: /Create course/ }).click();
  await page.waitForURL(/\/teacher\/courses\/\d+\/edit/);
  courseId = Number(page.url().match(/courses\/(\d+)/)![1]);

  await page.getByRole('button', { name: 'Add section' }).click();
  await page.getByLabel('Section title').fill('Halves');
  await page.getByLabel('Section title').press('Enter');
  for (const [title, id, minutes] of [['What is a half', 'aaaaaaaaaaa', '5'], ['Adding halves', 'bbbbbbbbbbb', '7']]) {
    await page.getByRole('button', { name: 'Add lesson' }).click();
    await page.getByLabel('Lesson title').fill(title);
    await page.getByLabel('Video URL').fill(`https://www.youtube.com/watch?v=${id}`);
    await page.getByLabel('Duration in minutes').fill(minutes);
    await page.getByRole('button', { name: 'Add lesson' }).last().click();
    await expect(page.getByTestId('lesson').filter({ hasText: title })).toBeVisible();
  }
});

test('editing course details sends only the changed fields', async () => {
  await page.getByRole('button', { name: 'Edit details' }).click();
  await page.getByLabel('Course title').fill('Fractions for Grade 4');
  await page.getByLabel('Price (₹)').fill('299');
  puts.length = 0;
  await page.getByRole('button', { name: 'Save details' }).click();
  await expect(page.getByRole('heading', { name: 'Fractions for Grade 4' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save details' })).toBeHidden();
  expect(puts.find((p) => p.url === `/api/courses/${courseId}`)?.body).toEqual({ title: 'Fractions for Grade 4', price: 299 });
});

test('renaming a section sends only the title', async () => {
  puts.length = 0;
  await page.getByRole('button', { name: 'Rename section Halves' }).click();
  await page.getByLabel('Section title').fill('Halves and quarters');
  await page.getByLabel('Section title').press('Enter');
  await expect(page.getByText('Halves and quarters')).toBeVisible();
  expect(puts).toEqual([{ url: expect.stringMatching(/^\/api\/sections\/\d+$/), body: { title: 'Halves and quarters' } }]);
});

test('editing a lesson sends only the new URL and the free-preview flag', async () => {
  puts.length = 0;
  await page.getByRole('button', { name: 'Edit lesson What is a half' }).click();
  await page.getByLabel('Video URL').fill('https://www.youtube.com/watch?v=ccccccccccc');
  await page.getByLabel(/Free preview/).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByLabel('Free preview')).toHaveCount(1);
  expect(puts[0]?.body).toEqual({ content: 'https://www.youtube.com/watch?v=ccccccccccc', isFree: true });
});

test('a rejected edit keeps the form open and shows the error', async () => {
  await page.getByRole('button', { name: 'Edit lesson Adding halves' }).click();
  await page.getByLabel('Video URL').fill('http://insecure.example.com/v.mp4');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.locator('[data-sonner-toast][data-type=error]').first()).toBeVisible();
  await expect(page.getByLabel('Video URL')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
});

test('row actions become visible on keyboard focus', async () => {
  await page.mouse.move(0, 0);
  const edit = page.getByRole('button', { name: 'Edit lesson Adding halves' });
  await edit.focus();
  await expect(edit).toHaveCSS('opacity', '1');
});

test('after publishing, anonymous visitors can play the free lesson but not the paid one', async ({ playwright }) => {
  await page.getByRole('button', { name: 'Publish course' }).click();
  await expect(page.getByText('Published', { exact: true })).toBeVisible();
  const anon = await playwright.request.newContext({ baseURL: process.env.E2E_BASE_URL });
  const course = (await (await anon.get(`/api/courses/${courseId}`)).json()).data;
  const lessons = course.sections[0].subSections as { title: string; content: string | null; locked: boolean; isFree: boolean }[];
  expect(lessons.find((l) => l.title === 'What is a half')).toMatchObject({ isFree: true, locked: false, content: 'https://www.youtube.com/watch?v=ccccccccccc' });
  expect(lessons.find((l) => l.title === 'Adding halves')).toMatchObject({ locked: true, content: null });
  expect(course).toMatchObject({ title: 'Fractions for Grade 4' });
  expect(Number(course.price)).toBe(299);
});

test('sections move up and down; the ends are disabled', async () => {
  await page.getByRole('button', { name: 'Add section' }).click();
  await page.getByLabel('Section title').fill('Quarters');
  await page.getByLabel('Section title').press('Enter');
  await expect(page.getByTestId('section')).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Move section Halves and quarters up' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Move section Quarters down' })).toBeDisabled();
  await page.getByRole('button', { name: 'Move section Quarters up' }).click();
  await expect.poll(sectionTitles).toEqual(['Quarters', 'Halves and quarters']);
});

test('lessons move, and the order survives a reload and reaches learners', async ({ playwright }) => {
  await page.getByRole('button', { name: 'Move lesson Adding halves up' }).click();
  await expect.poll(lessonTitles).toEqual(['Adding halves', 'What is a half']);
  await page.reload();
  await expect.poll(lessonTitles).toEqual(['Adding halves', 'What is a half']);
  const anon = await playwright.request.newContext({ baseURL: process.env.E2E_BASE_URL });
  const course = (await (await anon.get(`/api/courses/${courseId}`)).json()).data;
  expect(course.sections.map((s: { title: string }) => s.title)).toEqual(['Quarters', 'Halves and quarters']);
  expect(course.sections[1].subSections.map((l: { title: string }) => l.title)).toEqual(['Adding halves', 'What is a half']);
});

test('a reorder based on a stale list is refused and the editor refreshes', async () => {
  // Another tab adds a lesson the editor doesn't know about.
  const course = (await (await teacher.api.get(`/api/courses/${courseId}`)).json()).data;
  const sectionId = course.sections[1].id;
  const added = await teacher.api.post(`/api/sections/${sectionId}/subsections`, {
    data: { title: 'Echo', content: 'https://youtu.be/dQw4w9WgXcQ', duration: 3, order: 9 },
  });
  expect(added.status()).toBe(201);
  await page.getByRole('button', { name: 'Move lesson Adding halves down' }).click();
  await expect(page.locator('[data-sonner-toast][data-type=error]').first()).toBeVisible();
  await expect(page.getByTestId('lesson').filter({ hasText: 'Echo' })).toBeVisible();
});

test('on a phone, row actions are visible without hover and nothing overflows', async ({ browser }) => {
  const phone = await newUserContext(browser, { viewport: { width: 375, height: 800 }, storageState: await ctx.storageState() });
  const p = watchErrors(await phone.newPage(), errors, 'phone');
  await p.goto(`/teacher/courses/${courseId}/edit`);
  await expect(p.getByRole('button', { name: 'Edit lesson Echo' })).toHaveCSS('opacity', '1');
  expect(await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await phone.close();
});

test('no page errors or CSP violations', () => {
  expect(errors).toEqual([]);
});
