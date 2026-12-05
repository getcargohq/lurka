import { describe, expect, it } from 'vitest';
import type { PostCard, PublicResult } from '../types';
import { buildResultMetadata } from './resultMetadata';
import { buildPostSummary } from './testFixtures';

const RESULT_URL = 'https://lurka.example/p/1000';

function buildDone(post: Partial<PostCard>, couldBuy = 6, engaged = 34): PublicResult {
  const summary = buildPostSummary(couldBuy, engaged);
  return { outcome: 'done', summary: { ...summary, post: { ...summary.post, ...post } } };
}

describe('buildResultMetadata', () => {
  it('leads the title with whose post it is and what the read found', () => {
    const metadata = buildResultMetadata(buildDone({ authorName: 'Acme Labs' }), RESULT_URL);

    expect(metadata.title).toBe('Who could buy from Acme Labs’s post on X: 6 of 34');
    expect(metadata.openGraph).toMatchObject({ title: metadata.title, url: RESULT_URL });
  });

  it('names the author by handle when X gave no display name', () => {
    const metadata = buildResultMetadata(buildDone({ authorName: ' ' }), RESULT_URL);

    expect(metadata.title).toBe('Who could buy from @acme’s post on X: 6 of 34');
    expect(metadata.description).toMatch(/^@acme on X: /);
  });

  it('cuts a long name so the title stays within 60 characters', () => {
    const metadata = buildResultMetadata(
      buildDone({ authorName: 'The Very Long Name Of A Company Example' }, 1200, 45_000),
      RESULT_URL
    );

    expect(metadata.title).toBe('Who could buy from The Very Long…’s post: 1,200 of 45,000');
    expect(String(metadata.title).length).toBeLessThanOrEqual(60);
  });

  it('drops the network before cutting a name that fits without it', () => {
    const metadata = buildResultMetadata(
      buildDone({ postID: 'li-7531920733443121152', authorName: 'Jane Examplesson' }, 10, 23),
      RESULT_URL
    );

    expect(metadata.title).toBe('Who could buy from Jane Examplesson’s post: 10 of 23');
  });

  it('keeps an answer nobody engaged with out of search results', () => {
    expect(buildResultMetadata(buildDone({}, 6, 34), RESULT_URL).robots).toBeUndefined();
    expect(buildResultMetadata(buildDone({}, 0, 0), RESULT_URL).robots).toEqual({
      index: false,
      follow: true
    });
  });

  it('describes the author, the handle, an excerpt and the counts', () => {
    const metadata = buildResultMetadata(buildDone({ authorName: 'Acme' }), RESULT_URL);

    expect(metadata.description).toBe(
      'Acme (@acme) on X: “We just shipped our new pricing page.” Lurka read the 34 people who engaged: 6 could buy.'
    );
  });

  it('shortens a long post to an excerpt on one line', () => {
    const text = `Introducing Acme.\n\n${'Pricing that explains itself. '.repeat(10)}`;
    const metadata = buildResultMetadata(buildDone({ authorName: 'Acme', text }), RESULT_URL);

    expect(metadata.description).toMatch(/^Acme \(@acme\) on X: “Introducing Acme\. Pricing/);
    expect(metadata.description).toMatch(/…” Lurka read the 34 people who engaged: 6 could buy\.$/);
  });

  it('points the canonical address at the result page', () => {
    expect(buildResultMetadata(buildDone({}), RESULT_URL).alternates).toEqual({
      canonical: RESULT_URL
    });
  });

  it('keeps the plain title and the canonical address, out of search results, while the answer is not in', () => {
    const pending: PublicResult[] = [
      { outcome: 'notRead' },
      { outcome: 'queued', place: 3, isBudgetSpent: false },
      { outcome: 'running', startedAt: '', post: null, progress: null },
      { outcome: 'failed', reason: 'notReadable', message: 'X did not return that post.' }
    ];

    for (const result of pending) {
      expect(buildResultMetadata(result, RESULT_URL)).toEqual({
        title: 'Who could buy',
        alternates: { canonical: RESULT_URL },
        robots: { index: false, follow: true }
      });
    }
  });
});
