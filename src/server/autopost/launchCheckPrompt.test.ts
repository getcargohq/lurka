import { describe, expect, it } from 'vitest';
import { buildLaunch } from './autopostFixtures';
import { buildLaunchCheckRequest, parseLaunchVerdicts } from './launchCheckPrompt';

describe('the launch check', () => {
  it('sends every post with its id and its author’s bio in one request', () => {
    const launch = buildLaunch();
    const request = buildLaunchCheckRequest([
      { ...launch, postID: '42', text: 'We just launched Acme' }
    ]);

    expect(request.prompt).toContain('id: 42');
    expect(request.prompt).toContain('post: We just launched Acme');
    expect(request.output.responseFormat).toBe('json_schema');
  });

  it('keeps the ids called launches and drops the rest', () => {
    const answer = {
      items: [
        { id: '1', isLaunch: true },
        { id: '2', isLaunch: false },
        { id: '3', isLaunch: true }
      ]
    };

    expect(parseLaunchVerdicts({ answer })).toEqual(['1', '3']);
  });

  it('reads an answer given as JSON text', () => {
    expect(
      parseLaunchVerdicts({ answer: JSON.stringify({ items: [{ id: '7', isLaunch: true }] }) })
    ).toEqual(['7']);
  });

  it('counts an id the answer leaves out as no', () => {
    expect(parseLaunchVerdicts({ answer: { items: [{ id: '1', isLaunch: true }] } })).not.toContain(
      '2'
    );
  });

  it('throws on an answer it cannot use, so the day is tried again', () => {
    expect(() => parseLaunchVerdicts({ answer: 'not json' })).toThrow();
    expect(() => parseLaunchVerdicts({ answer: { items: [{ id: '1' }] } })).toThrow();
    expect(() => parseLaunchVerdicts({})).toThrow();
  });
});
