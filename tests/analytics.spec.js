const { test, expect } = require('./site');

const sent = (page) => page.evaluate(() => JSON.stringify(Array.from(window.dataLayer, (a) => Array.from(a)))).then(JSON.parse);

for (const path of ['/', '/privacy/', '/terms/', '/no-such-page']) {
  test(`${path} counts the visit, and a shared link's source`, async ({ page }) => {
    await page.goto(`${path}?ref=Forum`);
    const seen = await sent(page);
    expect(seen).toContainEqual(['config', 'G-1ZNGTPF459', { campaign_source: 'forum', campaign_medium: 'ref' }]);
    expect(seen).toContainEqual(['event', 'referral_visit', { ref: 'forum' }]);
  });
}

test('a visit with no shared link sets no source', async ({ page }) => {
  await page.goto('/');
  const seen = await sent(page);
  expect(seen).toContainEqual(['config', 'G-1ZNGTPF459', {}]);
  expect(seen.filter((a) => a[0] === 'event')).toEqual([]);
});

test('a click on the support address is counted as a contact', async ({ page }) => {
  await page.goto('/privacy/');
  await page.evaluate(() => document.addEventListener('click', (e) => e.preventDefault()));
  await page.getByRole('link', { name: 'support@seatspy.app' }).first().click();
  expect(await sent(page)).toContainEqual(['event', 'contact_click', { method: 'email', page_path: '/privacy/' }]);
});
