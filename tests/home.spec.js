const { test, expect, readToTheEnd } = require('./site');

test.describe('Learn and Tools', () => {
  const chips = (page) => page.getByRole('tab').allTextContents();
  const screen = (page) => page.getByRole('tabpanel').locator('h3').allTextContents();

  test('Learn opens on the Glossary with its five screens', async ({ page }) => {
    await page.goto('/');
    expect(await chips(page)).toEqual(['Glossary', 'Meet the Player Types', 'Terms Quiz', 'Type Training', 'Quiz Progress']);
    expect(await screen(page)).toEqual(['Glossary']);
  });

  test('Tools shows the two calculators, and Learn brings the study screens back', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Tools', exact: true }).click();
    expect(await chips(page)).toEqual(['Equity Calculators', 'ICM Calculator']);
    expect(await screen(page)).toEqual(['Equity Calculators']);
    await page.getByRole('button', { name: 'Learn', exact: true }).click();
    expect(await screen(page)).toEqual(['Glossary']);
  });

  test('a chip shows its screen, with the screenshot loaded', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('tab', { name: 'Type Training' }).click();
    expect(await screen(page)).toEqual(['Type Training']);
    const shot = page.getByRole('tabpanel').getByRole('img');
    await expect.poll(() => shot.evaluate((img) => img.complete && img.naturalWidth)).toBe(720);
  });

  test('the arrow keys move between chips and wrap around', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('tab', { name: 'Glossary' }).focus();
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('tab', { name: 'Quiz Progress' })).toBeFocused();
    expect(await screen(page)).toEqual(['Quiz Progress']);
    await page.keyboard.press('ArrowRight');
    expect(await screen(page)).toEqual(['Glossary']);
  });
});

test.describe('Questions', () => {
  test('each of the six questions opens to its answer from the keyboard', async ({ page }) => {
    await page.goto('/');
    const questions = page.locator('#faq details');
    await expect(questions).toHaveCount(6);
    for (const q of await questions.all()) {
      await expect(q.locator('p')).toBeHidden();
      await q.locator('summary').focus();
      await page.keyboard.press('Enter');
      await expect(q.locator('p')).toBeVisible();
    }
  });

  test('the hero’s “questions below” link lands on the questions', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'questions below' }).click();
    await expect(page.getByRole('heading', { name: 'Questions before your first game' })).toBeInViewport();
  });
});

test.describe('Without script', () => {
  test.use({ javaScriptEnabled: false });

  test('everything can be read, and every Learn screen is listed', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Questions before your first game' })).toBeVisible();
    await expect(page.locator('.learn-slide h3')).toHaveText(
      ['Glossary', 'Meet the Player Types', 'Terms Quiz', 'Type Training', 'Quiz Progress', 'Equity Calculators', 'ICM Calculator']);
    await expect(page.getByRole('button', { name: 'Tools', exact: true })).toBeHidden();
    await expect(page.getByAltText('A table of nine players, each seat showing the player\'s types')).toBeVisible();
  });
});

test.describe('The table', () => {
  test('nine seats, and two players swap from the keyboard', async ({ page }) => {
    await page.goto('/');
    const table = page.getByRole('group', { name: /A table in incognito mode/ });
    await expect(table.getByRole('button')).toHaveCount(9);
    await table.getByRole('button', { name: /^Dana R/ }).press('Enter');
    await table.getByRole('button', { name: /^Gus W/ }).press('Enter');
    await expect(page.locator('.peek-wrap [aria-live]')).toHaveText('Dana R and Gus W swapped seats.');
  });
});

test.describe('Shared links', () => {
  test('?ref= reaches analytics as a clean, lowercase source', async ({ page }) => {
    await page.goto('/?ref=PCF!!<b>');
    const sent = await page.evaluate(() => JSON.stringify(Array.from(window.dataLayer, (a) => Array.from(a))));
    expect(JSON.parse(sent)).toContainEqual(['event', 'referral_visit', { ref: 'pcfb' }]);
  });
});

test('the home page loads with no script errors', async ({ page }) => {
  await page.goto('/');
  await readToTheEnd(page);
  expect(page.problems).toEqual([]);
});

test.describe('Player type icons', () => {
  // the drawing commands of an icon, with numbers read as numbers so 2.500 and 2.5 are the same
  const drawing = (icon) => icon.evaluate((svg) => [...svg.querySelectorAll('path, circle, rect, ellipse, text')]
    .map((el) => (el.getAttribute('d') || el.textContent || el.outerHTML).replace(/-?\d*\.?\d+/g, (n) => String(Number(n)))).join('|'));

  test('a seat at the table wears the same icons as the thirteen player types', async ({ page }) => {
    await page.goto('/');
    const grid = (name) => page.locator('.type', { has: page.getByRole('heading', { name, exact: true }) }).locator('svg');
    const seat = page.getByRole('button', { name: 'Marco T, Big Bet Bully and LAG' }).locator('.face-shown svg');
    expect(await drawing(seat.nth(0))).toBe(await drawing(grid('Big Bet Bully')));
    expect(await drawing(seat.nth(1))).toBe(await drawing(grid('LAG')));
  });

  test('the grid shows all thirteen types, six for who they are and seven for how they play', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.types-group').nth(0).getByRole('heading', { level: 4 }))
      .toHaveText(['OMC', 'Rec', 'Miserable Reg', 'Big Bet Bully', 'Solid Reg', 'Thinking Player']);
    await expect(page.locator('.types-group').nth(1).getByRole('heading', { level: 4 }))
      .toHaveText(['NIT', 'Calling Station', 'Straight Forward', 'TAG', 'LAG', 'Loose Caller', 'Maniac']);
  });
});
