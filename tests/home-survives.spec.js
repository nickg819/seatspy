const { test, expect, readToTheEnd, fadedOut } = require('./site');

test('the page can be read when the table demo fails', async ({ page }) => {
  // an older browser with no replaceChildren, which the table demo needs
  await page.addInitScript(() => { delete Element.prototype.replaceChildren; });
  await page.goto('/');
  await readToTheEnd(page);
  await expect.poll(() => fadedOut(page)).toEqual([]);
});

test('the page can be read when its script does not load', async ({ page }) => {
  await page.route('**/home.js*', (route) => route.abort());
  await page.goto('/');
  await readToTheEnd(page);
  await expect.poll(() => fadedOut(page)).toEqual([]);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
