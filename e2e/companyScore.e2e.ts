import { expect, test } from '@playwright/test';

test('the company page shows the score number next to its label', async ({ page }) => {
  await page.goto('/app/organizations/northwind-analytics');
  const scoreField = page.locator('dt', { hasText: 'Company score' }).locator('xpath=..');
  await expect(scoreField.locator('dd')).toHaveText(/(Excellent|Good|Fair|Not a fit)\s*\d{1,3}$/);
});
