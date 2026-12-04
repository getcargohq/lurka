import { expect, type Page, test } from '@playwright/test';

// The suite runs on test fixtures against an empty result store, in order: the landing and the
// leaderboard are checked before any read, then as reads finish.
test.describe.configure({ mode: 'serial' });

const launchID = '2123850834622742627';
const hotTakeID = '2124450000000000024';
const zeroID = '2124466200000000001';
const launchPath = `/p/x/${launchID}`;
const zeroPath = `/p/x/${zeroID}`;
const answerTimeout = { timeout: 30_000 };

async function waitForAnswer(page: Page, couldBuy: number, engaged: number) {
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    new RegExp(`^${couldBuy}\\s*could buy,\\s*of ${engaged} who engaged\\.$`),
    answerTimeout
  );
}

test.describe('public pages', () => {
  test('a fresh deployment: the landing waits for its first answer, the board is empty', async ({
    page
  }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Find buyers engaged with your posts'
    );
    await expect(page.getByText('No post checked this week yet.', { exact: false })).toBeVisible();
    await expect(page.getByRole('region', { name: 'How it works' })).toBeVisible();
    await expect(page.getByText('An example, until the first post is checked here.')).toBeVisible();
    await expect(
      page.getByRole('region', { name: "This week's top posts" }).getByText(/: \d+ could buy/)
    ).toHaveCount(0);
    await page.goto('/leaderboard');
    await expect(
      page.getByRole('heading', { name: 'This week’s board is empty. Be on it.' })
    ).toBeVisible();
    await expect(
      page.getByLabel('A link to a post on X or LinkedIn', { exact: true })
    ).toBeVisible();
  });

  test('landing to reading to answer', async ({ page }) => {
    await page.goto('/');
    const field = page.getByLabel('A link to a post on X or LinkedIn', { exact: true });
    await field.fill(`https://x.com/aureeaubert/status/${launchID}`);
    await field.press('Enter');
    await expect(page).toHaveURL(launchPath);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('so far.', answerTimeout);
    await expect(page.getByText('Checking possible buyers for paid promotion')).toBeVisible();
    await waitForAnswer(page, 20, 121);
    await expect(page.getByRole('heading', { name: 'What they said' })).toBeVisible();
    await expect(
      page.getByRole('link', { name: /See (all [0-9,]+ buyers|who they are)/ })
    ).toBeInViewport();
    await expect(page.getByText('Asked how to version plays without breaking them')).toBeVisible();
    await expect(page.getByText('14 more, with names and how to reach them')).toBeVisible();
    const share = page.getByRole('link', { name: 'Share the number' });
    const intent = new URL(String(await share.getAttribute('href')));
    expect(intent.searchParams.get('text')).toContain(
      '276,632 views on @aureeaubert’s post. 20 could buy.'
    );
    expect(intent.searchParams.get('url')).toContain(launchPath);
  });

  test('a link that is not a post says so in place', async ({ page }) => {
    await page.goto('/');
    const field = page.getByLabel('A link to a post on X or LinkedIn', { exact: true });
    await field.fill('https://example.com/nope');
    await field.press('Enter');
    await expect(page.getByText('That is not a link to a post on X or LinkedIn')).toBeVisible();
  });

  test('public pages never carry a name or a reply word for word', async ({ request }) => {
    for (const path of [launchPath, '/', '/leaderboard']) {
      const html = await (await request.get(path)).text();
      for (const word of ['Maya', 'mayaops', 'Okafor', 'We break ours every quarter']) {
        expect(html, path).not.toContain(word);
      }
    }
  });

  test('a shared link reads the post on its first visit, and the landing shows real reads', async ({
    page
  }) => {
    await page.goto(`/p/x/${hotTakeID}`);
    await waitForAnswer(page, 21, 88);
    await page.goto('/');
    await expect(page.getByRole('region', { name: 'How it works' })).toBeVisible();
    const board = page.getByRole('region', { name: "This week's top posts" });
    const top = board.getByRole('link', { name: /Hot take/ });
    await expect(top).toBeVisible();
    await expect(top).toContainText('21');
    await expect(board.getByRole('link', { name: /Never ship/ })).toBeVisible();
    await expect(board.getByText(/checked .*: 21 could buy/)).toBeVisible();
    await expect(board.getByRole('link', { name: 'See all 2' })).toBeVisible();
    await top.click();
    await expect(page).toHaveURL(`/p/x/${hotTakeID}`);
  });

  test('the leaderboard ranks this week’s reads by people who could buy', async ({ page }) => {
    await page.goto('/leaderboard');
    const rows = page.getByRole('list', { name: "This week's posts" }).getByRole('listitem');
    await expect(rows.nth(0)).toContainText('Hot take');
    await expect(rows.nth(0)).toContainText('21');
    await expect(rows.nth(1)).toContainText('Never ship');
    await expect(rows.nth(2)).toContainText('Open spot.');
    await rows.nth(1).getByRole('link').click();
    await expect(page).toHaveURL(launchPath);
  });

  test('zero buyers and could not read', async ({ page }) => {
    await page.goto(zeroPath);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      '41 engaged.None could buy, yet.',
      answerTimeout
    );
    await expect(page.getByText('Bots, promoters')).toBeVisible();
    await page.getByRole('button', { name: 'Change who you sell to' }).click();
    await expect(page.getByLabel('Who do you sell to?')).toBeVisible();
    await page.keyboard.press('Escape');
    await page.goto('/p/x/1234567890123');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'X did not answerthis time.',
      answerTimeout
    );
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Check another post' })).toBeVisible();
    await page.goto('/leaderboard');
    await expect(page.getByRole('listitem').filter({ hasText: 'cold emails' })).toHaveCount(0);
  });

  test('the share cards', async ({ request }) => {
    for (const path of [
      `${launchPath}/opengraph-image`,
      `${launchPath}/twitter-image`,
      `${zeroPath}/opengraph-image`,
      '/p/x/1234567890123/opengraph-image',
      '/opengraph-image'
    ]) {
      const image = await request.get(path);
      expect(image.status(), path).toBe(200);
      expect(image.headers()['content-type']).toContain('image/png');
      // X refuses covers over 5MB; the painted sky must stay well under.
      expect((await image.body()).length, path).toBeLessThan(1_000_000);
    }
  });

  test('the command line asks whether a post was answered in public, and reads its skill', async ({
    request
  }) => {
    const answered = await request.get(`${launchPath}/answer.json`);
    expect(await answered.json()).toEqual({ isAnswered: true });
    const unread = await request.get('/p/x/1234567890123/answer.json');
    expect(await unread.json()).toEqual({ isAnswered: false });
    const skill = await request.get('/skill.md');
    expect(skill.status()).toBe(200);
    expect(await skill.text()).toContain('npx -y lurka check <post link> --yes');
  });

  test('a LinkedIn post answers on its own address, in LinkedIn’s words', async ({ page }) => {
    await page.goto('/p/li/7531920733443121152');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      /^\d+\s*could buy,\s*of \d+ who engaged\.$/,
      answerTimeout
    );
    await expect(page).toHaveTitle(/Jane Example’s post on LinkedIn/);
    await expect(page.getByText('linkedin.com/in/jane-example')).toBeVisible();
    await expect(page.getByText('reactions', { exact: true })).toBeAttached();
    await expect(page.getByText(', opens on LinkedIn')).toBeAttached();
  });

  test('an address from before LinkedIn redirects for good to the X one', async ({ request }) => {
    const page = await request.get('/p/1234567890123', { maxRedirects: 0 });
    expect(page.status()).toBe(308);
    expect(page.headers().location).toBe('/p/x/1234567890123');
    const answer = await request.get('/p/1234567890123/answer.json', { maxRedirects: 0 });
    expect(answer.headers().location).toBe('/p/x/1234567890123/answer.json');
    const unknown = await request.get('/p/fb/1234567890123');
    expect(unknown.status()).toBe(404);
  });

  test('the test sign-in only answers on test fixtures', async ({ request }) => {
    const response = await request.get('/test/sign-in?returnTo=/', { maxRedirects: 0 });
    expect(response.status()).toBe(307);
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('every public page fits the screen', async ({ page }) => {
    for (const path of ['/', launchPath, zeroPath, '/leaderboard']) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
    await page.goto('/p/x/2122700000000000018');
    await expect(page.getByText(/^Read \d+ of 19 people$/)).toBeVisible(answerTimeout);
    const readingOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(readingOverflow, 'the reading screen').toBeLessThanOrEqual(0);
    await page.goto(launchPath);
    await expect(
      page.getByRole('link', { name: /See (all [0-9,]+ buyers|who they are)/ })
    ).toBeInViewport();
    await expect(page.getByRole('link', { name: 'Share the number' })).toBeVisible();
  });
});
