/** A check started here runs in this request: Vercel's longest, for the biggest posts. */
export const maxDuration = 800;

/** Only the guides in `GUIDES` exist: any other slug is a 404. */
export const dynamicParams = false;

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GUIDES, getGuide, getOtherGuides } from '@/lib/guides';
import { PUBLIC_CONFIG } from '@/lib/lurkaConfig';
import { buildGuidePath } from '@/lib/routes';
import { GuideScreen } from '@/product/GuideScreen';
import { PublicFrame } from '@/product/PublicFrame';
import { getPublicProof } from '@/server/data/publicResults';
import { getFrameAccount } from '@/server/frameAccount';

/** The site's own share card: the guides have no image of their own. */
const SHARE_IMAGE = { url: '/opengraph-image', width: 1200, height: 630 };

export function generateStaticParams() {
  return GUIDES.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({ params }: PageProps<'/guides/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (guide === null) return {};
  const path = buildGuidePath(guide.slug);
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: path },
    openGraph: {
      title: guide.title,
      description: guide.description,
      url: path,
      type: 'article',
      images: [{ ...SHARE_IMAGE, alt: guide.heading }]
    },
    twitter: { card: 'summary_large_image', title: guide.title, description: guide.description }
  };
}

export default async function GuideRoute({ params }: PageProps<'/guides/[slug]'>) {
  const { slug } = await params;
  const guide = getGuide(slug);
  if (guide === null) notFound();
  const [account, proof] = await Promise.all([
    getFrameAccount(buildGuidePath(guide.slug)),
    getPublicProof(PUBLIC_CONFIG.guideProofCount)
  ]);
  return (
    <PublicFrame account={account} footer="checkAgain">
      <GuideScreen
        guide={guide}
        proof={proof.posts}
        latest={proof.latest}
        otherGuides={getOtherGuides(guide.slug)}
        now={Date.now()}
      />
    </PublicFrame>
  );
}
