// Shared setup. No test reaches the real internet: every request that leaves localhost is
// stopped here, so nothing lands in the Formspree inbox or in Google Analytics.
const base = require('@playwright/test');

const test = base.test.extend({
  page: async ({ page }, use) => {
    const problems = [];
    page.on('pageerror', (e) => problems.push(e.message));
    await page.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
    page.problems = problems;
    await use(page);
  },
});

// Scrolls to the bottom in steps, the way a reader would, so sections that wait to be seen get seen.
const readToTheEnd = (page) => page.evaluate(async () => {
  for (let y = 0; y < document.body.scrollHeight; y += 400) {
    scrollTo(0, y);
    await new Promise((done) => setTimeout(done, 40));
  }
});

// What a reader cannot see: text that is still faded out after they have scrolled past it.
const fadedOut = (page) => page.locator('h1, h2, h3, p, li, summary').evaluateAll((els) => els
  .filter((el) => el.getClientRects().length && !el.closest('.sr'))
  .filter((el) => { for (let n = el; n; n = n.parentElement) if (getComputedStyle(n).opacity === '0') return true; return false; })
  .map((el) => el.textContent.trim().slice(0, 40)));

module.exports = { test, expect: base.expect, readToTheEnd, fadedOut };
