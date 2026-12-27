import { defineConfig, devices } from '@playwright/test';
const port = 3123;
export default defineConfig({
  testDir: 'e2e', forbidOnly: Boolean(process.env.CI), fullyParallel: true, reporter: 'list',
  use: { baseURL: `http://localhost:${port}`, locale: 'en-US', trace: 'retain-on-failure', actionTimeout: 8000 },
  projects: [{ name: 'desktop', use: { ...devices['Desktop Chrome'] } }, { name: 'phone', use: { ...devices['Pixel 7'] } }],
  webServer: {
    // Built here too, because the Pay button depends on the payment keys at build time.
    command: `npx next build && npx next start -p ${port}`, timeout: 120_000, url: `http://localhost:${port}`, reuseExistingServer: false,
    env: { NODE_OPTIONS: '--import ./e2e/fake-dodo.mjs', DODO_PAYMENTS_API_KEY: 'fake', DODO_PRODUCT_ID: 'pdt_fake', DODO_MODE: 'test', SITE_URL: '' },
  },
});
