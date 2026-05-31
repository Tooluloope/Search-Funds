import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;

// E2E runs against the Vite dev server. The API is mocked in-browser via
// page.route (see e2e/fixtures), which intercepts before Vite's /api proxy, so
// the real Express server is not required and the data stays deterministic.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 1 : undefined,
  reporter: isCI ? [['html', { open: 'never' }], ['github']] : [['html', { open: 'never' }], ['list']],

  timeout: 30_000,
  expect: { timeout: 7_000 },

  use: {
    // 127.0.0.1 (not localhost) to match Vite's --host and avoid IPv6/::1 mismatch.
    baseURL: 'http://127.0.0.1:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],

  webServer: {
    command: 'npm run dev',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: !isCI,
    timeout: 60_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
