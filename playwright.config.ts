import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright config para LattesDirector.
 * Aponta para o dev server Tauri/Vite em localhost:1420.
 */
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30_000,
  retries: 1,
  reporter: [['list'], ['html', { outputFolder: 'tests/reports', open: 'never' }]],

  use: {
    baseURL: 'http://localhost:1420',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  // Não sobe o servidor aqui — o Diretor roda `npm run dev` manualmente.
  webServer: undefined,
});
