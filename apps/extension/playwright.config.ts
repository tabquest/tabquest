import { defineConfig } from '@playwright/test';

/** Real browser checks against the Chrome build in dist/. Run `pnpm build:chrome` first. */
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'node_modules/.cache/playwright',
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  workers: 2,
});
