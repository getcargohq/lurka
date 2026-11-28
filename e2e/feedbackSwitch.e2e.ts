import { expect, test } from '@playwright/test';

test('a rep can switch their answer to "Was this useful?"', async ({ page }) => {
  await page.goto('/app/organizations/northwind-analytics');
  await page.waitForLoadState('networkidle');
  const yes = page.getByRole('radio', { name: 'Yes' });
  const notReally = page.getByRole('radio', { name: 'Not really' });

  await yes.click();
  await expect(yes).toHaveAttribute('aria-checked', 'true');
  await notReally.click();
  await expect(notReally).toHaveAttribute('aria-checked', 'true');
  await page.waitForTimeout(2500);
  await expect(notReally).toHaveAttribute('aria-checked', 'true');
  await yes.click();
  await expect(yes).toHaveAttribute('aria-checked', 'true');
  await page.waitForTimeout(2500);
  await expect(yes).toHaveAttribute('aria-checked', 'true');
});
