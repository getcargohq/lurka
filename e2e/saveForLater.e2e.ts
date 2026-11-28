import { expect, test } from '@playwright/test';

test('save for later follows every click, even while a save is still running', async ({ page }) => {
  await page.goto('/app/organizations/northwind-analytics');
  await page.waitForLoadState('networkidle');
  const saveButton = page.getByRole('main').getByRole('button', { name: /^Save/ });
  const startedSaved = (await saveButton.getAttribute('aria-pressed')) === 'true';

  await saveButton.click();
  await saveButton.click();

  await expect(saveButton).toHaveAttribute('aria-pressed', String(startedSaved));
  await page.waitForTimeout(1500);
  await expect(saveButton).toHaveAttribute('aria-pressed', String(startedSaved));
});
