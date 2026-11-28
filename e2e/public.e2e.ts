import { expect, test } from '@playwright/test';

const launchPath = '/p/2123850834622742627';
const zeroPath = '/p/2124466200000000001';

test.describe('public pages on demo data', () => {
  test('landing to reading to answer', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('276,632 views.20 could buy.');
    await page
      .getByLabel('A link to a post on X')
      .fill('https://x.com/aureeaubert/status/2123850834622742627');
    await page.getByRole('button', { name: 'Find my buyers' }).first().click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('so far.');
    await expect(page.getByText('Checking possible buyers for paid promotion')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('121 engaged.20 could buy.', {
      timeout: 20_000
    });
    await expect(page).toHaveURL(launchPath);
    await expect(page.getByRole('heading', { name: 'The 20 who could buy' })).toBeVisible();
    await expect(page.getByText('Asked how to version plays without breaking them')).toBeVisible();
    await expect(
      page.getByText('+ 14 more, with who they are and how to reach them')
    ).toBeVisible();
  });

  test('a link that is not a post says so in place', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('A link to a post on X').fill('https://example.com/nope');
    await page.getByRole('button', { name: 'Find my buyers' }).first().click();
    await expect(page.getByText('That is not a link to a post on X')).toBeVisible();
  });

  test('public pages never carry a name or a reply word for word', async ({ request }) => {
    const html = await (await request.get(launchPath)).text();
    for (const word of ['Maya', 'mayaops', 'Okafor', 'We break ours every quarter']) {
      expect(html).not.toContain(word);
    }
  });

  test('zero buyers and could not read', async ({ page }) => {
    await page.goto(zeroPath);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      '41 engaged.None could buy, yet.'
    );
    await expect(page.getByText('Bots and paid promoters')).toBeVisible();
    await page.getByRole('button', { name: 'Change who you sell to' }).click();
    await expect(page.getByLabel('Who do you sell to?')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.goto('/p/1234567890123');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('X did not answerthis time.');
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Check another post' })).toBeVisible();
  });

  test('the leaderboard and the share card', async ({ page, request }) => {
    await page.goto('/leaderboard');
    await expect(page.getByText('Week of 2026-11-30 · sample data')).toBeVisible();
    await expect(page.getByRole('cell', { name: /Northfold Agents/ })).toBeVisible();
    const image = await request.get(`${launchPath}/opengraph-image`);
    expect(image.status()).toBe(200);
    expect(image.headers()['content-type']).toContain('image/png');
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('the landing and the answer fit the screen', async ({ page }) => {
    for (const path of ['/', launchPath, zeroPath, '/leaderboard']) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
    await page.goto(launchPath);
    await expect(page.getByRole('link', { name: 'See who they are, free' }).last()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Share the number' }).last()).toBeVisible();
  });
});
