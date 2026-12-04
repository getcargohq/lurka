import { expect, type Page, test } from '@playwright/test';

const launchID = '2123850834622742627';

async function signIn(page: Page, returnTo: string) {
  await page.goto(`/test/sign-in?returnTo=${encodeURIComponent(returnTo)}`);
}

test.describe('signed in on test fixtures', () => {
  test('The unlock button signs in and opens the post', async ({ page }) => {
    await page.goto(`/p/x/${launchID}`);
    await page.getByRole('link', { name: /See (all [0-9,]+ buyers|who they are)/ }).click();
    await expect(page).toHaveURL(`/app/posts/${launchID}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      /^20\s*could buy,\s*of 121 sorted\.$/
    );
    await expect(page.getByText(/^Checked /)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'What they said' })).toHaveCount(0);
    await expect(page.getByRole('tab', { name: /All 20/ })).toBeVisible();
    await expect(page.getByText('maya@northfold.io')).toBeVisible();
    await page.getByRole('tab', { name: /Said something/ }).click();
    await expect(page.getByText('Reposted without a comment')).toHaveCount(0);
  });

  test('the post page downloads its people as CSV', async ({ page }) => {
    await signIn(page, `/app/posts/${launchID}`);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('link', { name: 'Download CSV' }).click()
    ]);
    expect(download.suggestedFilename()).toBe(`lurka-${launchID}.csv`);
    const csv = await (await page.request.get(`/app/posts/${launchID}/people.csv`)).text();
    expect(csv.split('\n')[0]).toContain('work_email');
    expect(csv.split('\n')).toHaveLength(21);
  });

  test('People: tabs, search, the person panel and Escape', async ({ page }) => {
    await signIn(page, '/app/people');
    await expect(page.getByRole('heading', { name: 'Warmest right now' })).toBeVisible();
    await page
      .getByRole('listitem')
      .getByRole('button', { name: /mayaops/ })
      .click();
    const panel = page.getByRole('dialog');
    await expect(panel.getByText('Why they could buy')).toBeVisible();
    await expect(panel.getByRole('link', { name: 'Reply on X' })).toBeVisible();
    await expect(panel.getByText('Lurka never sends anything. You reply yourself.')).toBeVisible();
    await expect(page).toHaveURL(/person=mayaops/);
    await page.keyboard.press('Escape');
    await expect(panel).toHaveCount(0);
    await page.getByLabel('Search name, handle, bio').fill('ledgerline');
    await expect(page.getByRole('button', { name: /dokafor/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /mayaops/ })).toHaveCount(0);
  });

  test('By company opens a company and shows everyone at it', async ({ page }) => {
    await signIn(page, '/app/people?view=company');
    await expect(page.getByText('named in 10 bios')).toBeVisible();
    await page.getByRole('button', { name: 'See all 10 at @northfold' }).click();
    await expect(page.getByRole('tab', { name: 'Warmest' })).toHaveAttribute(
      'data-state',
      'active'
    );
    await expect(page.getByLabel('Search name, handle, bio')).toHaveValue('@northfold');
    await page.getByLabel('Search name, handle, bio').fill('');
    await page.getByRole('tab', { name: 'By company' }).click();
    await page.getByRole('button', { name: /@harborline/ }).click();
    await expect(page.getByRole('button', { name: /nadiak/ })).toBeVisible();
  });

  test('Posts: the composer checks a post and the table opens it', async ({ page }) => {
    await signIn(page, '/app/posts');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Posts 7');
    await page
      .getByLabel('A link to a post on X or LinkedIn')
      .fill('https://x.com/someone/status/12345');
    await page.getByRole('button', { name: 'Check', exact: true }).click();
    await expect(page.getByText('Test fixtures have seven posts')).toBeVisible();
    await page
      .getByLabel('A link to a post on X or LinkedIn')
      .fill(`https://x.com/aureeaubert/status/${launchID}`);
    await page.getByRole('button', { name: 'Check', exact: true }).click();
    await expect(page).toHaveURL(`/app/posts/${launchID}`);
    await page.getByRole('link', { name: 'Posts', exact: true }).click();
    await page.getByRole('link', { name: /Hot take/ }).click();
    await expect(
      page.getByText('Hot take: most GTM stacks are five tools pretending to be one.')
    ).toBeVisible();
  });

  test('signed out, the app sends you to sign in and back', async ({ page }) => {
    await page.goto('/app/people?view=company');
    await expect(page).toHaveURL('/app/people?view=company');
    await expect(page.getByRole('tab', { name: 'By company' })).toHaveAttribute(
      'data-state',
      'active'
    );
  });
});
