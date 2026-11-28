import { instant } from '@next/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

const routes = [
  {
    path: '/app',
    section: 'Today',
    startPath: '/app/organizations',
    linkSelector: 'a[href="/app"]'
  },
  {
    path: '/app/organizations',
    section: 'Companies',
    startPath: '/app',
    linkSelector: 'a[href="/app/organizations"]'
  },
  {
    path: '/app/organizations/northwind-analytics',
    section: 'Companies',
    startPath: '/app',
    linkSelector: 'a[href="/app/organizations/northwind-analytics"]'
  },
  {
    path: '/app/contacts',
    section: 'Contacts',
    startPath: '/app',
    linkSelector: 'a[href="/app/contacts"]'
  }
];

const menuRoutes = [{ path: '/app/settings', section: 'Settings' }];

async function expectPageFrame(page: Page, _section: string): Promise<void> {
  await expect(
    page.locator('[data-slot="sidebar"]').filter({ visible: true }).first()
  ).toBeVisible();
  await expect(page.locator('[data-slot="skeleton"]:visible').first()).toBeVisible();
}

async function expectLoadedPage(page: Page): Promise<void> {
  await expect(page.locator('[data-slot="skeleton"]:visible')).toHaveCount(0);
}

async function openContactPanel(page: Page): Promise<string> {
  await page.goto('/app/contacts');
  await expectLoadedPage(page);
  await page.locator('tbody tr').first().click();
  const expandLink = page.getByRole('link', { name: 'Expand view' });
  await expect(expandLink).toBeVisible();
  return (await expandLink.getAttribute('href')) ?? '';
}

for (const route of routes) {
  test.describe(`${route.section} (${route.path})`, () => {
    test('shows the page frame at once on a first load', async ({ page, baseURL }) => {
      await instant(
        page,
        async () => {
          await page.goto(route.path);
          await expectPageFrame(page, route.section);
        },
        { baseURL }
      );
      await expectLoadedPage(page);
    });

    test('shows the page frame at once on a click', async ({ page }) => {
      await page.goto(route.startPath);
      await expectLoadedPage(page);
      await instant(page, async () => {
        await page.locator(route.linkSelector).first().click();
        await page.waitForURL((url) => url.pathname === route.path);
        await expectPageFrame(page, route.section);
      });
      await expectLoadedPage(page);
    });
  });
}

for (const route of menuRoutes) {
  test(`${route.section} (${route.path}) shows the page frame at once on a first load`, async ({
    page,
    baseURL
  }) => {
    await instant(
      page,
      async () => {
        await page.goto(route.path);
        await expectPageFrame(page, route.section);
      },
      { baseURL }
    );
    await expectLoadedPage(page);
  });
}

test('the user menu opens Settings', async ({ page }) => {
  await page.goto('/app');
  await page.locator('[data-slot="sidebar-footer"] button').filter({ visible: true }).click();
  await page.getByRole('menuitem', { name: 'Settings' }).click();
  await page.waitForURL((url) => url.pathname === '/app/settings');
});

test.describe('Contact profile (/contacts/[contactID])', () => {
  test('shows the page frame at once on a first load', async ({ page, baseURL }) => {
    const contactPath = await openContactPanel(page);
    const freshPage = await page.context().newPage();
    await instant(
      freshPage,
      async () => {
        await freshPage.goto(contactPath);
        await expectPageFrame(freshPage, 'Contacts');
      },
      { baseURL }
    );
    await expectLoadedPage(freshPage);
  });

  test('shows the page frame at once on a click', async ({ page }) => {
    const contactPath = await openContactPanel(page);
    await instant(page, async () => {
      await page.getByRole('link', { name: 'Expand view' }).click();
      await page.waitForURL((url) => url.pathname === contactPath);
      await expectPageFrame(page, 'Contacts');
    });
    await expectLoadedPage(page);
  });
});

test('settings opens on the You tab, and Project holds signals and scoring', async ({ page }) => {
  await page.goto('/app/settings');
  await expect(page.getByRole('tab', { name: 'You' })).toHaveAttribute('aria-selected', 'true');
  await page.getByRole('tab', { name: 'Project' }).click();
  await expect(page.getByRole('heading', { name: 'What we look out for' })).toBeVisible();
});
