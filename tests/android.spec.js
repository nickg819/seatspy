const { test, expect } = require('./site');

// /android/ reads latest.json from colossalhippo.com and forwards to the build it names.
const latest = (page, answer) => page.route('https://colossalhippo.com/seatspy/latest.json*', (route) => (answer
  ? route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(answer) })
  : route.abort()));
const SORRY = 'The install page did not load. Email support@seatspy.app and I will send the link.';

test.describe('SeatSpy for Android', () => {
  test('forwards to the newest build on expo.dev', async ({ page }) => {
    await latest(page, { android: { link: 'https://expo.dev/artifacts/eas/abc.apk' } });
    await page.route('https://expo.dev/**', (route) => route.fulfill({ contentType: 'text/html', body: '<h1>Expo build</h1>' }));
    await page.goto('/android/');
    await expect(page).toHaveURL('https://expo.dev/artifacts/eas/abc.apk');
  });

  test('will not forward to a link that is not on expo.dev', async ({ page }) => {
    await latest(page, { android: { link: 'https://example.com/seatspy.apk' } });
    await page.goto('/android/');
    await expect(page.locator('#status')).toHaveText(SORRY);
    await expect(page).toHaveURL('/android/');
  });

  test('says who to email when the build list cannot be read', async ({ page }) => {
    await latest(page, null);
    await page.goto('/android/');
    await expect(page.locator('#status')).toHaveText(SORRY);
    await expect(page.locator('#status').getByRole('link', { name: 'support@seatspy.app' })).toHaveAttribute('href', 'mailto:support@seatspy.app');
  });
});
