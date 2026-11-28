const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DOCS = path.join(ROOT, 'docs');
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true })
  .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const files = walk(DOCS).map((f) => path.relative(DOCS, f).split(path.sep).join('/'));
const read = (f) => fs.readFileSync(path.join(DOCS, f), 'utf8');

test('nothing in docs is left unused', () => {
  // read by GitHub Pages, browsers, crawlers or a licence, not by a page
  const KEPT = ['.nojekyll', 'CNAME', '404.html', 'robots.txt', 'sitemap.xml', 'fonts/OFL.txt'];
  const text = files.filter((f) => /\.(html|css|js|xml|txt)$/.test(f)).map(read).join('\n')
    + fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const named = (f) => (f.endsWith('index.html') ? true : new RegExp(`(^|[^\\w-])${f.split('/').pop().replace(/\./g, '\\.')}`, 'm').test(text));
  expect(files.filter((f) => !KEPT.includes(f) && !named(f))).toEqual([]);
});

test('no two images are the same picture', () => {
  const seen = new Map();
  const twins = [];
  for (const f of files.filter((name) => /\.(webp|png)$/.test(name))) {
    const key = fs.readFileSync(path.join(DOCS, f)).toString('base64');
    if (seen.has(key)) twins.push(`${f} = ${seen.get(key)}`); else seen.set(key, f);
  }
  expect(twins).toEqual([]);
});

test('robots.txt welcomes crawlers and the sitemap lists the pages people should find', () => {
  expect(read('robots.txt')).toContain('Sitemap: https://seatspy.app/sitemap.xml');
  expect(read('robots.txt')).not.toMatch(/^Disallow: \S/m);
  const listed = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  expect(listed).toEqual(['https://seatspy.app/', 'https://seatspy.app/privacy/', 'https://seatspy.app/terms/']);
});

test('every page is valid HTML', async () => {
  const { HtmlValidate } = require('html-validate');
  const check = new HtmlValidate({ extends: ['html-validate:recommended'], rules: { 'doctype-style': 'off' } });
  const wrong = [];
  for (const f of files.filter((name) => name.endsWith('.html'))) {
    const report = await check.validateString(read(f), f);
    for (const r of report.results) for (const m of r.messages) wrong.push(`${f}:${m.line} ${m.message}`);
  }
  expect(wrong).toEqual([]);
});
