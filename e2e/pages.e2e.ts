import { expect, test } from '@playwright/test';

const examplePath = '/p/2123850834622742627';

test.describe('demo pages', () => {
  test('home opens on the composer and the example result', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Your post got views. Who could actually buy?'
    );
    await expect(page.getByLabel('A link to a post on X')).toBeVisible();
    await expect(page.getByText('Example: Cargo’s own launch post, 2026-11-20')).toBeVisible();
  });

  test('pasting the example opens its result, with the list locked', async ({ page }) => {
    await page.goto('/');
    await page
      .getByLabel('A link to a post on X')
      .fill(`https://x.com/getcargohq/status/2123850834622742627`);
    await page.getByRole('button', { name: 'Find the buyers' }).click();
    await expect(page).toHaveURL(examplePath);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('20 could buy.');
    await expect(page.getByText('See the 20 who could buy, with their work email')).toBeVisible();
    await expect(page.getByText('Ada Lindqvist')).toHaveCount(0);
  });

  test('signing in unlocks the list on the same page', async ({ page }) => {
    await page.goto(examplePath);
    await page.getByRole('link', { name: 'Sign in with Cargo' }).last().click();
    await expect(page).toHaveURL(examplePath);
    await expect(page.getByText('20 people could buy')).toBeVisible();
    await expect(page.getByText('ada@northwind.example')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Download CSV' })).toBeVisible();
  });

  test('the leaderboard and the share card render', async ({ page, request }) => {
    await page.goto('/leaderboard');
    await expect(page.getByText('Sample', { exact: true })).toBeVisible();
    await expect(page.getByRole('cell', { name: /Northwind Sync/ })).toBeVisible();
    const image = await request.get(`${examplePath}/opengraph-image`);
    expect(image.status()).toBe(200);
    expect(image.headers()['content-type']).toContain('image/png');
  });
});
