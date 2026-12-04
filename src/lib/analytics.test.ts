import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendPostRefused, sendPostSubmitted } from './analytics';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the funnel events', () => {
  it('names the network of a pasted post, and sends nothing for a link that is not one', () => {
    const gtag = vi.fn();
    vi.stubGlobal('window', { gtag });

    sendPostSubmitted(
      'https://www.linkedin.com/feed/update/urn:li:activity:7531920733443121152',
      'site'
    );
    sendPostSubmitted('https://x.com/acme/status/2123850834622742627', 'app');
    sendPostSubmitted('not a post', 'site');
    sendPostRefused('site');

    expect(gtag.mock.calls).toEqual([
      ['event', 'post_submitted', { network: 'linkedin', surface: 'site' }],
      ['event', 'post_submitted', { network: 'x', surface: 'app' }],
      ['event', 'post_refused', { surface: 'site' }]
    ]);
  });

  it('does nothing while Google Analytics is not loaded', () => {
    vi.stubGlobal('window', {});

    expect(() => sendPostRefused('app')).not.toThrow();
  });
});
