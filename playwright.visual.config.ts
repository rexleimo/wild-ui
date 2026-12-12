import { defineConfig } from '@playwright/test';
import browser from './playwright.config';

export default defineConfig({
  ...browser,
  webServer: undefined,
  globalSetup: './test/visual/start.mjs',
  testDir: './test/visual',
  use: { ...browser.use, baseURL: process.env.WILD_VISUAL_URL || 'http://127.0.0.1:4179', viewport: { width: 1000, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' },
  expect: { toHaveScreenshot: { animations: 'disabled', maxDiffPixelRatio: 0.001 } },
});
