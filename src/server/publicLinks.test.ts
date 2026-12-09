import { afterEach, describe, expect, it, vi } from 'vitest';
import { getBotShareURL, getShareURL } from './publicLinks';

vi.mock('server-only', () => ({}));

describe('answer links', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('ends the link the bot writes on X with a slash, so it never ends in /x/<digits>', () => {
    vi.stubEnv('APP_BASE_URL', 'https://lurka.example/');

    expect(getShareURL('2123850834622742627')).toBe(
      'https://lurka.example/p/x/2123850834622742627'
    );
    expect(getBotShareURL('2123850834622742627')).toBe(
      'https://lurka.example/p/x/2123850834622742627/'
    );
    expect(getBotShareURL('li-7531920733443121152')).toBe(
      'https://lurka.example/p/li/7531920733443121152/'
    );
  });
});
