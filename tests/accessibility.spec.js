const { test, expect, readToTheEnd } = require('./site');
const { AxeBuilder } = require('@axe-core/playwright');

const PAGES = { 'Home': '/', 'Privacy Policy': '/privacy/', 'Terms of Use': '/terms/', 'Page Not Found': '/no-such-page' };
const WIDTHS = { desktop: { width: 1280, height: 900 }, phone: { width: 390, height: 844 } };

for (const [name, path] of Object.entries(PAGES)) {
  for (const [device, viewport] of Object.entries(WIDTHS)) {
    test(`${name} passes the accessibility rules on a ${device}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.goto(path);
      await readToTheEnd(page);
      await page.waitForTimeout(400); // let the last fade finish, so contrast is measured at full strength
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice']).analyze();
      expect(violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
    });
  }
}
