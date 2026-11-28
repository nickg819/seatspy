const { test, expect } = require('@playwright/test');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// A page names its files with a version, like home.css?v=15, so browsers fetch a changed file
// rather than reuse an old copy. This compares the branch with main: a file that changed must
// have a new number wherever a page names it.
const ROOT = path.join(__dirname, '..');
const BASE = process.env.BASE_REF || 'origin/main';
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const PAGES = ['docs/index.html', 'docs/404.html', 'docs/android/index.html', 'docs/privacy/index.html', 'docs/terms/index.html'];
const versions = (html) => new Map([...html.matchAll(/(?:src|href)="([^"?:]+)\?v=(\d+)"/g)].map((m) => [m[1], m[2]]));

test('a changed file gets a new version number on every page that names it', () => {
  let changed;
  try { changed = git('diff', '--name-only', BASE, '--', 'docs').split('\n').filter(Boolean); } catch { test.skip(true, `no ${BASE} to compare with`); }
  const stale = [];
  for (const page of PAGES) {
    let before;
    try { before = versions(git('show', `${BASE}:${page}`)); } catch { continue; }
    const dir = path.posix.dirname(page);
    for (const [ref, now] of versions(fs.readFileSync(path.join(ROOT, page), 'utf8'))) {
      const file = ref.startsWith('/') ? `docs${ref}` : path.posix.normalize(`${dir}/${ref}`);
      if (changed.includes(file) && before.get(ref) === now) stale.push(`${page} still names ${ref}?v=${now}`);
    }
  }
  expect(stale).toEqual([]);
});
