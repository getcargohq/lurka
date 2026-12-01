import { afterEach, describe, expect, it, vi } from 'vitest';
import { getAt } from '../../lib/testFixtures';
import { getAuthorPhoto } from './authorPhoto';

const PHOTO_URL = 'https://pbs.twimg.com/profile_images/1/sample_normal.jpg';

describe('the author photo on a share card', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('asks X for the sharper 200 by 200 photo', async () => {
    const fetchSpy = vi.fn(async (_url: URL) => new Response(null, { status: 404 }));
    vi.stubGlobal('fetch', fetchSpy);

    await getAuthorPhoto(PHOTO_URL);

    expect(String(getAt(fetchSpy.mock.calls, 0)[0])).toBe(
      'https://pbs.twimg.com/profile_images/1/sample_200x200.jpg'
    );
  });

  it('turns the photo into a data URI', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/jpeg' } })
      )
    );
    expect(await getAuthorPhoto(PHOTO_URL)).toBe('data:image/jpeg;base64,AQID');
  });

  it('never fetches from anywhere but X', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    expect(await getAuthorPhoto('https://example.com/a_normal.jpg')).toBe('');
    expect(await getAuthorPhoto('http://pbs.twimg.com/a_normal.jpg')).toBe('');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('falls back to the initial when the photo fails or is not an image', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('timeout');
      })
    );
    expect(await getAuthorPhoto(PHOTO_URL)).toBe('');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('<html>', { headers: { 'content-type': 'text/html' } }))
    );
    expect(await getAuthorPhoto(PHOTO_URL)).toBe('');
  });
});
