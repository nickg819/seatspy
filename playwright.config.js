const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'tests',
  testIgnore: 'live/**',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: 'http://localhost:4173', viewport: { width: 1280, height: 900 }, trace: 'off' },
  webServer: { command: 'node tests/serve.js', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI },
});
