const { defineConfig } = require('@playwright/test');

// Checks of the real seatspy.app. They only read: no browser, no form, no analytics.
module.exports = defineConfig({
  testDir: 'tests/live',
  retries: 2,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: 'https://seatspy.app', trace: 'off' },
});
