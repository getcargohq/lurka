import { describe, expect, it } from 'vitest';
import { buildLaunch } from './autopostFixtures';
import { buildLaunchCheckRequest, parseLaunchVerdicts } from './launchCheckPrompt';

/** Launches 1 to 3 by @acme; the first mentions @acmehq. */
const CANDIDATES = [
  buildLaunch({ postID: '1', mentionedHandles: ['AcmeHQ'] }),
  buildLaunch({ postID: '2' }),
  buildLaunch({ postID: '3' })
];

describe('the launch check', () => {
  it('sends every post with its id, author, bio and mentions in one request', () => {
    const launch = buildLaunch();
    const request = buildLaunchCheckRequest([
      { ...launch, postID: '42', text: 'We just launched Acme', mentionedHandles: ['acmehq'] }
    ]);

    expect(request.prompt).toContain('id: 42');
    expect(request.prompt).toContain('author: @acme');
    expect(request.prompt).toContain('mentions: @acmehq');
    expect(request.prompt).toContain('post: We just launched Acme');
    expect(request.output.responseFormat).toBe('json_schema');
  });

  it('keeps the posts called launches, with their company, and drops the rest', () => {
    const answer = {
      items: [
        { id: '1', isLaunch: true, companyHandle: 'acmehq' },
        { id: '2', isLaunch: false, companyHandle: null },
        { id: '3', isLaunch: true, companyHandle: '@acme' }
      ]
    };

    expect(parseLaunchVerdicts({ answer }, CANDIDATES)).toEqual([
      { postID: '1', companyHandle: 'AcmeHQ' },
      { postID: '3', companyHandle: 'acme' }
    ]);
  });

  it('drops a company handle that is neither the author nor mentioned in the post', () => {
    const answer = { items: [{ id: '2', isLaunch: true, companyHandle: 'madeup' }] };

    expect(parseLaunchVerdicts({ answer }, CANDIDATES)).toEqual([
      { postID: '2', companyHandle: null }
    ]);
  });

  it('keeps a launch whose answer names no company', () => {
    expect(
      parseLaunchVerdicts({ answer: { items: [{ id: '1', isLaunch: true }] } }, CANDIDATES)
    ).toEqual([{ postID: '1', companyHandle: null }]);
  });

  it('reads an answer given as JSON text', () => {
    const answer = JSON.stringify({ items: [{ id: '7', isLaunch: true, companyHandle: null }] });

    expect(parseLaunchVerdicts({ answer }, CANDIDATES)).toEqual([
      { postID: '7', companyHandle: null }
    ]);
  });

  it('counts an id the answer leaves out as no', () => {
    const verdicts = parseLaunchVerdicts(
      { answer: { items: [{ id: '1', isLaunch: true, companyHandle: null }] } },
      CANDIDATES
    );

    expect(verdicts.map(({ postID }) => postID)).toEqual(['1']);
  });

  it('throws on an answer it cannot use, so the day is tried again', () => {
    expect(() => parseLaunchVerdicts({ answer: 'not json' }, CANDIDATES)).toThrow();
    expect(() => parseLaunchVerdicts({ answer: { items: [{ id: '1' }] } }, CANDIDATES)).toThrow();
    expect(() => parseLaunchVerdicts({}, CANDIDATES)).toThrow();
  });
});
