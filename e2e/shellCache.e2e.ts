import { expect, test } from '@playwright/test';

const shellRequestPattern = /\/api\/(settings|today)(\?|$)/;

test('keeps the sidebar name and today count while the next page reloads them', async ({
  page
}) => {
  await page.goto('/app');
  const sidebarFooter = page.locator('[data-slot="sidebar-footer"]:visible');
  await expect(sidebarFooter).toContainText('Camille Martin');
  const todayText = await page.locator('a[href="/app"]:visible').first().textContent();
  const todayCount = todayText !== null ? todayText : '';

  await page.route(shellRequestPattern, () => {});
  await page.locator('a[href="/app/organizations"]:visible').first().click();
  await page.waitForURL((url) => url.pathname === '/app/organizations');

  await expect(sidebarFooter).toContainText('Camille Martin');
  await expect(page.locator('a[href="/app"]:visible').first()).toHaveText(todayCount);
});
