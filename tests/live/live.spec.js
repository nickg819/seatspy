const { test, expect } = require('@playwright/test');

for (const path of ['/', '/privacy/', '/terms/', '/android/', '/og.png']) {
  test(`${path} is up`, async ({ request }) => {
    expect((await request.get(path)).status()).toBe(200);
  });
}

test('an address with no page answers Page Not Found', async ({ request }) => {
  const res = await request.get('/no-such-page');
  expect(res.status()).toBe(404);
  expect(await res.text()).toContain('Page Not Found');
});

test('the home page is the SeatSpy page, with its script and styles', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain('<title>SeatSpy Poker');
  for (const ref of [...html.matchAll(/(?:src|href)="((?:home|analytics)\.[^"]+)"/g)].map((m) => m[1])) {
    expect((await request.get(`/${ref}`)).status(), ref).toBe(200);
  }
});

// /android/ and the app both read this file from the other site. If it moves or changes shape,
// Android testers cannot install.
test('the Android build list names an expo.dev link that seatspy.app is allowed to read', async ({ request }) => {
  const res = await request.get('https://colossalhippo.com/seatspy/latest.json', { headers: { Origin: 'https://seatspy.app' } });
  expect(res.status()).toBe(200);
  expect(['*', 'https://seatspy.app']).toContain(res.headers()['access-control-allow-origin']);
  const latest = await res.json();
  expect(latest.android.link).toMatch(/^https:\/\/expo\.dev\//);
});

test('the outside links in the Privacy Policy still lead somewhere', async ({ request }) => {
  const html = await (await request.get('/privacy/')).text();
  const links = [...new Set([...html.matchAll(/<a href="(https:\/\/[^"]+)"/g)].map((m) => m[1]))];
  expect(links.length).toBeGreaterThan(3);
  const gone = [];
  for (const url of links) {
    const status = await request.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (link check)' }, timeout: 20000 })
      .then((res) => res.status(), (e) => e.message.split('\n')[0]);
    // 403 and 429 mean a site turned a robot away, not that the page is gone
    if (status !== 403 && status !== 429 && !(status >= 200 && status < 400)) gone.push(`${url} answered ${status}`);
  }
  expect(gone).toEqual([]);
});
