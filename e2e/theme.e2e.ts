import { expect, test } from '@playwright/test';

test.describe('theme', () => {
  test('is light until dark is picked from the user menu, and the pick survives a reload', async ({
    page
  }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/app/posts');
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await page.getByRole('button', { name: /Aurelien/ }).click();
    await page.getByRole('menuitem', { name: 'Dark mode' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.goto('/');
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.goto('/app/posts');
    await page.getByRole('button', { name: /Aurelien/ }).click();
    await page.getByRole('menuitem', { name: 'Light mode' }).click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
  });

  test('the public header switches the theme in one click, and it sticks', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto('/');
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.getByRole('button', { name: 'Switch to light mode' }).click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);
  });
});
