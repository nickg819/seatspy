const { test, expect } = require('./site');

// Formspree is never called. Each test answers the request itself and keeps what was sent.
const formspree = async (page, answer) => {
  const sent = [];
  await page.route('https://formspree.io/**', (route) => {
    const body = route.request().postData() || '';
    sent.push(Object.fromEntries([...body.matchAll(/name="([^"]+)"\r\n\r\n([^\r]*)/g)].map((m) => [m[1], m[2]])));
    return answer === 'offline' ? route.abort()
      : route.fulfill({ status: answer, contentType: 'application/json', body: '{}', headers: { 'access-control-allow-origin': '*' } });
  });
  return sent;
};
const events = (page) => page.evaluate(() => JSON.stringify(Array.from(window.dataLayer, (a) => Array.from(a)).filter((a) => a[0] === 'event')))
  .then(JSON.parse);

test.describe('Request beta access', () => {
  test('an iPhone tester is thanked and told to expect a TestFlight invite', async ({ page }) => {
    const sent = await formspree(page, 200);
    await page.goto('/');
    const form = page.locator('#request');
    await form.getByLabel('Email on your Apple ID').fill('tester@example.com');
    await form.getByRole('button', { name: 'Request beta access' }).click();
    await expect(form.getByText('Thanks. I will send a TestFlight invite to that email.')).toBeVisible();
    await expect(form.getByRole('link', { name: 'Install SeatSpy for Android' })).toBeHidden();
    expect(sent).toEqual([{ phone: 'iPhone', email: 'tester@example.com', _subject: 'SeatSpy beta request', _gotcha: '' }]);
  });

  test('an Android tester is asked for a plain email and gets the install link', async ({ page }) => {
    const sent = await formspree(page, 200);
    await page.goto('/');
    const form = page.locator('#request');
    await form.getByText('Android', { exact: true }).click();
    await form.getByLabel('Email', { exact: true }).fill('tester@example.com');
    await form.getByRole('button', { name: 'Request beta access' }).click();
    await expect(form.getByText('Thanks. You can install SeatSpy now.')).toBeVisible();
    await expect(form.getByRole('link', { name: 'Install SeatSpy for Android' })).toHaveAttribute('href', 'android/');
    expect(sent[0].phone).toBe('Android');
  });

  test('analytics hears which phone and which form, and never the email', async ({ page }) => {
    await formspree(page, 200);
    await page.goto('/');
    const form = page.locator('.closing');
    await form.getByLabel('Email on your Apple ID').fill('tester@example.com');
    await form.getByRole('button', { name: 'Request beta access' }).click();
    await expect(form.getByText(/^Thanks/)).toBeVisible();
    const seen = await events(page);
    expect(seen).toContainEqual(['event', 'beta_request', { phone: 'iPhone', form_location: 'footer' }]);
    expect(JSON.stringify(seen)).not.toContain('tester@example.com');
  });

  for (const [name, answer] of [['Formspree turns the request down', 422], ['the phone is offline', 'offline']]) {
    test(`when ${name}, the tester sees what to do and can try again`, async ({ page }) => {
      await formspree(page, answer);
      await page.goto('/');
      const form = page.locator('#request');
      await form.getByLabel('Email on your Apple ID').fill('tester@example.com');
      await form.getByRole('button', { name: 'Request beta access' }).click();
      await expect(form.getByRole('alert')).toContainText('That did not go through. Try again, or email support@seatspy.app.');
      await expect(form.getByRole('button', { name: 'Request beta access' })).toBeEnabled();
      expect(await events(page)).toEqual([]);
    });
  }

  test('a screen reader hears the thanks, and the keyboard stays in the form', async ({ page }) => {
    await formspree(page, 200);
    await page.goto('/');
    const form = page.locator('#request');
    await form.getByLabel('Email on your Apple ID').fill('tester@example.com');
    await page.keyboard.press('Enter');
    const thanks = form.getByRole('status');
    await expect(thanks).toHaveText('Thanks. I will send a TestFlight invite to that email.');
    await expect(thanks).toBeFocused();
  });
});
