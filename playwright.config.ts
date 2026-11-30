import { defineConfig } from '@playwright/test';

const explicitBaseUrl = (process.env.PLAYWRIGHT_BASE_URL ?? process.env.BASE_URL)?.trim();
const resolvedBaseUrl = explicitBaseUrl
  ? new URL(explicitBaseUrl).origin
  : 'http://127.0.0.1:4174';

export default defineConfig({
  testDir: './tests',
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  fullyParallel: false,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: resolvedBaseUrl,
    headless: true,
    viewport: { width: 1280, height: 800 },
    permissions: ['clipboard-read', 'clipboard-write'],
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
    },
  ],
  webServer: explicitBaseUrl
    ? undefined
    : {
        command: 'npx vite --host 127.0.0.1 --port 4174 --strictPort',
        url: 'http://127.0.0.1:4174',
        reuseExistingServer: !process.env.CI,
        timeout: 30_000,
      },
});
