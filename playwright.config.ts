import { defineConfig, devices } from '@playwright/test';

// E2E_PORT runs the suite beside a server already on 3100.
const port = process.env.E2E_PORT !== undefined ? Number(process.env.E2E_PORT) : 3100;
const baseURL = `http://localhost:${port}`;
const cacheFolder = `.cache-e2e-${port}`;

export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL,
    trace: 'off'
  },
  // The public suite starts from an empty store and reads posts into it in order; the rest of
  // the suite reads posts too, so it waits for the public suite to finish.
  projects: [
    {
      name: 'public',
      testMatch: 'public.e2e.ts',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } }
    },
    {
      name: 'chromium',
      testIgnore: 'public.e2e.ts',
      dependencies: ['public'],
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } }
    }
  ],
  // Each run starts from an empty result store, so the landing and the leaderboard begin empty.
  webServer: {
    command: `rm -rf ${cacheFolder} && npm run build && npm start -- --port ${port}`,
    url: baseURL,
    timeout: 300_000,
    reuseExistingServer: false,
    env: {
      LURKA_TEST_FIXTURES: 'true',
      LURKA_CACHE_DIR: cacheFolder,
      LURKA_LOCAL_SIGN_IN: 'false',
      CARGO_API_TOKEN: '',
      PUBLIC_VISITOR_DAILY_CAP: '100'
    }
  }
});
