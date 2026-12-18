import { defineConfig } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT ?? 3001);

export default defineConfig({
  testDir: './e2e',
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: `http://localhost:${PORT}`, trace: 'on-first-retry' },
  webServer: {
    command: `npm run build && npm start -- -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    // E2E=1 enables POST /api/reset so each test starts from a known state
    env: { E2E: '1', AUTH_SECRET: 'e2e-secret', REVALIDATE_SECRET: 'e2e-reval' },
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
