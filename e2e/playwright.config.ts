import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, devices } from '@playwright/test';

// Browser tests against the production build served with vercel.json's headers and
// /api rewrite, talking to a real backend and Postgres. See README "End-to-end tests".
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.env.BACKEND_DIR ??= path.resolve(root, '../Ed-Tech-Platform-backend');
// Inside the repo (git-ignored), not a predictable name in the shared temp folder.
process.env.E2E_BACKEND_LOG ??= path.join(root, '.e2e', 'backend.log');
process.env.E2E_BASE_URL ??= 'http://localhost:4180';
// Prisma migrations use the direct URL; for a local test database it's the same one.
if (process.env.DATABASE_URL) process.env.DATABASE_URL_UNPOOLED ??= process.env.DATABASE_URL;
const CI = !!process.env.CI;

export default defineConfig({
  testDir: '.',
  outputDir: path.join(root, 'test-results'),
  globalSetup: './support/global-setup.ts',
  // One worker: the flows share one database and the backend's rate limits.
  workers: 1,
  fullyParallel: false,
  retries: CI ? 1 : 0,
  forbidOnly: CI,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: CI ? [['list'], ['html', { open: 'never', outputFolder: path.join(root, 'playwright-report') }]] : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL,
    trace: CI ? 'retain-on-failure' : 'off',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
  },
  webServer: [
    {
      command: 'node e2e/support/start-backend.mjs',
      cwd: root,
      url: 'http://localhost:3000/api/ready',
      reuseExistingServer: !CI,
      timeout: 120_000,
      stdout: 'ignore',
    },
    {
      command: 'npm run build && node e2e/support/prodlike-server.mjs',
      cwd: root,
      url: process.env.E2E_BASE_URL,
      reuseExistingServer: !CI,
      timeout: 180_000,
    },
  ],
});
