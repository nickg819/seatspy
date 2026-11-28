const { test, expect } = require('./site');

const PAGES = ['/', '/privacy/', '/terms/', '/android/', '/no-such-page'];

for (const path of PAGES) {
  test(`every link, image, style and script on ${path} is there`, async ({ page, request }) => {
    if (path === '/android/') await page.route('**/latest.json*', (route) => route.abort());
    await page.goto(path);
    const refs = await page.evaluate(() => [...document.querySelectorAll('a[href], link[href], script[src], img[src]')]
      .map((el) => el.href || el.src));
    const local = [...new Set(refs)].filter((url) => url.startsWith('http://localhost'));
    expect(local.length).toBeGreaterThan(0);
    const missing = [];
    for (const url of local) {
      const res = await request.get(url);
      if (res.status() !== 200) { missing.push(`${url} is ${res.status()}`); continue; }
      const hash = new URL(url).hash.slice(1);
      if (hash && !(await res.text()).includes(`id="${hash}"`)) missing.push(`${url} has nothing with that id`);
    }
    expect(missing).toEqual([]);
  });
}

test('every image on the home page is drawn at the shape of its file', async ({ page }) => {
  await page.goto('/');
  const wrong = await page.evaluate(() => Promise.all([...document.images].map(async (img) => {
    const file = new Image();
    file.src = img.src;
    await file.decode();
    const stated = img.getAttribute('width') / img.getAttribute('height');
    const actual = file.naturalWidth / file.naturalHeight;
    return Math.abs(stated - actual) / actual > 0.02 ? `${img.getAttribute('src')}: says ${stated.toFixed(3)}, is ${actual.toFixed(3)}` : null;
  })).then((all) => all.filter(Boolean)));
  expect(wrong).toEqual([]);
});

test('every image has a description', async ({ page }) => {
  for (const path of PAGES.slice(0, 3)) {
    await page.goto(path);
    expect(await page.locator('img:not([alt]), img[alt=""]').count(), path).toBe(0);
  }
});

test('an address with no page shows Page Not Found and a way home', async ({ page }) => {
  const res = await page.goto('/no-such-page');
  expect(res.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Page Not Found' })).toBeVisible();
  await page.getByRole('link', { name: 'seatspy.app', exact: true }).click();
  await expect(page).toHaveURL('/');
});
