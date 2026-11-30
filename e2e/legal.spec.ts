import { expect, test } from '@playwright/test';
import { PASSWORD, uniqueEmail, watchErrors } from './support/helpers';

// Privacy policy, terms, and consent at signup (SEC-17).

const errors: string[] = [];

for (const [path, heading] of [['/privacy', 'Privacy policy'], ['/terms', 'Terms of service']] as const) {
  test(`${path} is public, versioned and marked as a draft`, async ({ page }) => {
    watchErrors(page, errors);
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    await expect(page.getByText(/^Version \d{4}-\d{2}-\d{2}$/)).toBeVisible();
    await expect(page.getByRole('note')).toContainText('Draft, needs legal review');
  });
}

test('the landing page footer links to both pages', async ({ page }) => {
  watchErrors(page, errors);
  await page.goto('/');
  const footer = page.locator('footer');
  await footer.getByRole('link', { name: 'Privacy', exact: true }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  await page.goto('/');
  await footer.getByRole('link', { name: 'Terms', exact: true }).click();
  await expect(page).toHaveURL(/\/terms$/);
});

test('signing up needs agreement to the terms and privacy policy', async ({ page }) => {
  watchErrors(page, errors);
  await page.goto('/signup');
  await page.fill('#firstName', 'Consent');
  await page.fill('#lastName', 'Check');
  await page.fill('#email', uniqueEmail('consent'));
  await page.fill('#password', PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  // The required checkbox stops the form; nothing is sent.
  await expect(page).toHaveURL(/\/signup$/);
  expect(await page.locator('#acceptTerms').evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);
  await expect(page.getByRole('link', { name: 'privacy policy' })).toHaveAttribute('href', '/privacy');

  const signup = page.waitForRequest((r) => r.url().endsWith('/api/auth/signup'));
  await page.check('#acceptTerms');
  await page.getByRole('button', { name: 'Create account' }).click();
  expect((await signup).postDataJSON()).toMatchObject({ acceptTerms: true, termsVersion: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });
  await page.waitForURL(/\/student/);
});

test('no page errors or CSP violations', () => {
  expect(errors).toEqual([]);
});
