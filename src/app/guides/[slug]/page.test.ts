import { describe, expect, it, vi } from 'vitest';
import { GUIDES } from '@/lib/guides';
import GuideRoute, { dynamicParams, generateMetadata, generateStaticParams } from './page';

// The UI kit ships for the Next.js bundler only; these tests are about the route, not the screen.
vi.mock('@/product/GuideScreen', () => ({ GuideScreen: () => null }));
vi.mock('@/product/PublicFrame', () => ({ PublicFrame: () => null }));

function buildProps(slug: string) {
  return { params: Promise.resolve({ slug }), searchParams: Promise.resolve({}) };
}

describe('the guide pages', () => {
  it('builds a page for every guide, and nothing else', () => {
    expect(generateStaticParams()).toEqual(GUIDES.map((guide) => ({ slug: guide.slug })));
    expect(dynamicParams).toBe(false);
  });

  it('gives every guide its own title, description and canonical address', async () => {
    for (const guide of GUIDES) {
      const metadata = await generateMetadata(buildProps(guide.slug));
      expect(metadata.title).toBe(guide.title);
      expect(metadata.description).toBe(guide.description);
      expect(metadata.alternates).toEqual({ canonical: `/guides/${guide.slug}` });
    }
  });

  it('answers an unknown slug with a 404 before reading anything', async () => {
    await expect(GuideRoute(buildProps('how-to-go-viral'))).rejects.toMatchObject({
      digest: 'NEXT_HTTP_ERROR_FALLBACK;404'
    });
  });
});
