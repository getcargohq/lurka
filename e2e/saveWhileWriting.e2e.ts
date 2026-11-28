import { expect, test } from '@playwright/test';

const slowMessageMilliseconds = 4000;

test('saving a company does not wait for a message that is still being written', async ({
  page
}) => {
  await page.route('**/api/organization/message**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, slowMessageMilliseconds));
    await route.continue();
  });
  await page.goto('/app/organizations/litware');
  await page.waitForLoadState('networkidle');
  const main = page.getByRole('main');

  await main.getByRole('button', { name: 'Write it differently' }).click();
  await expect(main.getByRole('button', { name: 'Writing…' })).toBeVisible();
  await main.getByRole('button', { name: /^Save/ }).click();

  await expect(page.getByText('Saved for later.', { exact: true }).first()).toBeVisible({
    timeout: slowMessageMilliseconds / 2
  });
});
