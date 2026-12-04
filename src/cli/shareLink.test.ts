import { describe, expect, it } from 'vitest';
import { findShareLink } from './shareLink';

const BASE = 'https://lurka.example/';

function answerWith(body: unknown, status = 200) {
  const requested: string[] = [];
  const fetchURL = async (url: string) => {
    requested.push(url);
    return new Response(JSON.stringify(body), { status });
  };
  return { requested, fetchURL };
}

describe('findShareLink', () => {
  it('answers the public page when its answer is finished', async () => {
    const { requested, fetchURL } = answerWith({ isAnswered: true });
    await expect(findShareLink('100', BASE, fetchURL)).resolves.toBe(
      'https://lurka.example/p/x/100'
    );
    expect(requested).toEqual(['https://lurka.example/p/x/100/answer.json']);
  });

  it('prints no link for a post not answered in public', async () => {
    const { fetchURL } = answerWith({ isAnswered: false });
    await expect(findShareLink('100', BASE, fetchURL)).resolves.toBeNull();
  });

  it('prints no link when the route is missing, answers something else, or the network fails', async () => {
    await expect(findShareLink('100', BASE, answerWith({}, 404).fetchURL)).resolves.toBeNull();
    await expect(findShareLink('100', BASE, answerWith('<html>').fetchURL)).resolves.toBeNull();
    const offline = async () => {
      throw new TypeError('fetch failed');
    };
    await expect(findShareLink('100', BASE, offline)).resolves.toBeNull();
  });
});
