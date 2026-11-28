import { expect, type Page, test } from '@playwright/test';

async function openApp(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
}

async function countSkeletonsDuring(page: Page, navigate: () => Promise<void>): Promise<number> {
  await page.evaluate(() => {
    const seen = { count: 0 };
    (window as unknown as { skeletonsSeen: typeof seen }).skeletonsSeen = seen;
    new MutationObserver(() => {
      seen.count = Math.max(seen.count, document.querySelectorAll('[data-slot="skeleton"]').length);
    }).observe(document.body, { childList: true, subtree: true, attributes: true });
  });
  await navigate();
  await page.waitForTimeout(1500);
  return page.evaluate(
    () => (window as unknown as { skeletonsSeen: { count: number } }).skeletonsSeen.count
  );
}

test('going back to a page visited a moment ago shows it without a loading skeleton', async ({
  page
}) => {
  await openApp(page, '/app/organizations');
  const sidebar = page.locator('[data-sidebar="sidebar"]');
  await sidebar.getByRole('link', { name: 'Contacts' }).click();
  await expect(page).toHaveURL(/\/contacts$/);
  await expect(
    page.getByRole('main').getByRole('table').filter({ visible: true }).getByRole('row').nth(1)
  ).toBeVisible();
  await page.waitForLoadState('networkidle');
  await sidebar.getByRole('link', { name: 'Companies' }).click();
  await expect(page).toHaveURL(/\/organizations$/);
  await page.waitForLoadState('networkidle');

  const skeletons = await countSkeletonsDuring(page, () =>
    sidebar.getByRole('link', { name: 'Contacts' }).click()
  );

  await expect(page).toHaveURL(/\/contacts$/);
  expect(skeletons).toBe(0);
});

test('a company saved for later shows in Saved right away, even though Saved was just visited', async ({
  page
}) => {
  await openApp(page, '/app/organizations/litware');
  const sidebar = page.locator('[data-sidebar="sidebar"]');
  const saveButton = page
    .getByRole('main')
    .getByRole('button', { name: /^Save/ })
    .filter({ visible: true });
  const wasSaved = (await saveButton.getAttribute('aria-pressed')) === 'true';
  await sidebar.getByRole('link', { name: 'Companies' }).click();
  await page
    .getByRole('main')
    .getByRole('tab', { name: 'Saved' })
    .filter({ visible: true })
    .click();
  await expect(page).toHaveURL(/view=saved/);
  await expect(page.getByRole('main').getByRole('heading', { name: /^Saved\d+$/ })).toBeVisible();
  await page.waitForLoadState('networkidle');
  await page.goBack();
  await page.goBack();
  await expect(page).toHaveURL(/litware/);
  await page.waitForLoadState('networkidle');

  await saveButton.click();
  await expect(saveButton).toHaveAttribute('aria-pressed', String(!wasSaved));
  await expect(
    page.getByText(wasSaved ? 'Removed from Saved.' : 'Saved for later.', { exact: true }).first()
  ).toBeVisible();
  await sidebar.getByRole('link', { name: 'Companies' }).click();
  await page
    .getByRole('main')
    .getByRole('tab', { name: 'Saved' })
    .filter({ visible: true })
    .click();
  await expect(page).toHaveURL(/view=saved/);

  const litware = page
    .getByRole('main')
    .getByRole('link', { name: 'Litware', exact: true })
    .filter({ visible: true });
  if (wasSaved) await expect(litware).toHaveCount(0);
  else await expect(litware.first()).toBeVisible();
});

test('a company saved just before opening Saved shows there at once, while the save is still running', async ({
  page
}) => {
  await openApp(page, '/app/organizations/litware');
  const sidebar = page.locator('[data-sidebar="sidebar"]');
  const saveButton = page
    .getByRole('main')
    .getByRole('button', { name: /^Save/ })
    .filter({ visible: true });
  await expect(saveButton).toHaveAttribute('aria-pressed', 'false');
  await page.route('**/organizations/litware', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return route.continue();
  });

  await saveButton.click();
  await sidebar.getByRole('link', { name: 'Companies' }).click();
  await page
    .getByRole('main')
    .getByRole('tab', { name: 'Saved' })
    .filter({ visible: true })
    .click();
  await expect(page).toHaveURL(/view=saved/);

  await expect(
    page
      .getByRole('main')
      .getByRole('link', { name: 'Litware', exact: true })
      .filter({ visible: true })
      .first()
  ).toBeVisible({ timeout: 1000 });
});
