import { expect, test } from '@playwright/test';

const unknownPages = [
  {
    path: '/this-page-does-not-exist',
    section: 'Not found',
    title: 'We could not find that page.',
    backLabel: "Back to today's list",
    backHref: '/app'
  },
  {
    path: '/app/settings/does-not-exist',
    section: 'Not found',
    title: 'We could not find that page.',
    backLabel: "Back to today's list",
    backHref: '/app'
  },
  {
    path: '/app/organizations/does-not-exist',
    section: 'Companies',
    title: 'We could not find that company.',
    backLabel: 'Back to companies',
    backHref: '/app/organizations',
    isStreamed: true
  },
  {
    path: '/app/contacts/does-not-exist',
    section: 'Contacts',
    title: 'We could not find that person.',
    backLabel: 'Back to contacts',
    backHref: '/app/contacts',
    isStreamed: true
  }
];

for (const unknownPage of unknownPages) {
  test(`shows the not-found page for ${unknownPage.path}`, async ({ page }) => {
    const response = await page.goto(unknownPage.path);

    if (unknownPage.isStreamed) {
      await expect(page.locator('meta[name="robots"][content="noindex"]').first()).toBeAttached();
    } else {
      expect(response?.status()).toBe(404);
    }
    await expect(
      page.locator('[data-slot="sidebar"]').filter({ visible: true }).first()
    ).toBeVisible();
    await expect(page.getByText(unknownPage.title)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(0);

    await page.getByRole('link', { name: unknownPage.backLabel }).click();
    await page.waitForURL((url) => url.pathname === unknownPage.backHref);
  });
}
