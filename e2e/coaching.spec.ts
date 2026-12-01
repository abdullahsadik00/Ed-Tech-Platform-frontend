import { expect, test } from '@playwright/test';
import { apiSignUp, login, makeInstructor, newUserContext, publishedCourse, watchErrors } from './support/helpers';

// The coaching-centre pitch kit: /coaching and the Learners view it promises.

const errors: string[] = [];

test('/coaching tells an owner what it does, with real screenshots and the walkthrough video', async ({ page }) => {
  watchErrors(page, errors);
  await page.goto('/');
  await page.getByRole('link', { name: 'For coaching centres' }).first().click();
  await expect(page).toHaveURL(/\/coaching$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('See who watched every lesson');

  // The call to action opens WhatsApp with a prefilled message to the configured number.
  const pilot = page.getByRole('link', { name: /Book a free pilot on WhatsApp/ }).first();
  await expect(pilot).toHaveAttribute('href', /^https:\/\/wa\.me\/\d{10,15}\?text=/);
  await expect(pilot).toHaveAttribute('target', '_blank');
  await expect(pilot).toHaveAttribute('rel', /noopener/);

  // Every screenshot loads (they're lazy, so scroll each into view).
  const shots = page.locator('main figure img');
  await expect(shots).toHaveCount(4);
  for (const img of await shots.all()) {
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  }

  // The video is served as MP4 and has a poster and a text alternative.
  const video = page.locator('video');
  await expect(video).toHaveAttribute('poster', /walkthrough-poster\.webp$/);
  const mp4 = await page.request.get('/coaching/walkthrough.mp4');
  expect(mp4.status()).toBe(200);
  expect(mp4.headers()['content-type']).toBe('video/mp4');
  await expect(page.getByText('Read the walkthrough instead')).toBeVisible();

  // What isn't built yet is said plainly.
  await expect(page.getByRole('heading', { name: 'Not yet' })).toBeVisible();
  await expect(page.getByText('Fee collection')).toBeVisible();
});

test('on a phone the page fits the screen', async ({ browser }) => {
  const ctx = await newUserContext(browser, { viewport: { width: 375, height: 800 } });
  const page = watchErrors(await ctx.newPage(), errors, 'phone');
  await page.goto('/coaching');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await ctx.close();
});

test('the Learners view shows who finished which lesson, only to the course’s teacher', async ({ browser }) => {
  const teacher = await makeInstructor(await apiSignUp('Neha'));
  const { courseId } = await publishedCourse(teacher, { title: 'Class 9 Science', lessons: ['Atoms', 'Molecules'] });
  const course = (await (await teacher.api.get(`/api/courses/${courseId}`)).json()).data;
  const [atoms] = course.sections[0].subSections;

  const learner = await apiSignUp('Kabir');
  expect((await learner.api.post(`/api/courses/${courseId}/enroll`)).status()).toBe(201);
  expect((await learner.api.post(`/api/progress/${courseId}/subsections/${atoms.id}`)).ok()).toBe(true);

  const ctx = await newUserContext(browser);
  const page = watchErrors(await ctx.newPage(), errors, 'teacher');
  await login(page, teacher.email);
  await page.waitForURL(/\/teacher/);
  await page.goto(`/teacher/courses/${courseId}/edit`);
  await page.getByRole('link', { name: 'Learners' }).click();
  await expect(page).toHaveURL(new RegExp(`/teacher/courses/${courseId}/learners$`));

  const row = page.getByTestId('learners-table').getByRole('row', { name: /Kabir Tester/ });
  await expect(row).toContainText('50%');
  await expect(row.getByLabel('Finished Atoms')).toBeVisible();
  await expect(row.getByLabel('Not finished Molecules')).toBeVisible();
  // A marketplace course: the teacher sees the name, not the email.
  await expect(row).not.toContainText(learner.email);
  await ctx.close();

  // Another teacher is told they can't see it.
  const other = await makeInstructor(await apiSignUp('Other'));
  const ctx2 = await newUserContext(browser);
  const page2 = watchErrors(await ctx2.newPage(), errors, 'other');
  await login(page2, other.email);
  await page2.waitForURL(/\/teacher/);
  await page2.goto(`/teacher/courses/${courseId}/learners`);
  await expect(page2.getByRole('alert')).toContainText('You can only see learners of courses you manage');
  await ctx2.close();
});

test('no page errors or CSP violations', () => {
  expect(errors).toEqual([]);
});
