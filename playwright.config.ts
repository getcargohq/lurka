import { defineConfig, devices } from '@playwright/test';

// E2E_PORT runs the suite beside a server already on 3100.
const port = process.env.E2E_PORT !== undefined ? Number(process.env.E2E_PORT) : 3100;
const baseURL = `http://localhost:${port}`;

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
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } }
    }
  ],
  webServer: {
    command: `npm run build && npm start -- --port ${port}`,
    url: baseURL,
    timeout: 300_000,
    reuseExistingServer: false,
    env: {
      REALREACH_DEMO: 'true'
    }
  }
});
