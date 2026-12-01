import 'server-only';
import { ImageResponse } from 'next/og';
import type { Cover } from '../../types';
import { getPublicResult } from '../data/publicResults';
import { getAuthorPhoto } from './authorPhoto';
import { getCardFonts } from './cardFonts';
import { CoverCard } from './coverCard';

export const shareImageSize = { width: 1200, height: 630 };

function getCover(result: Awaited<ReturnType<typeof getPublicResult>>): Cover {
  if (result.outcome === 'done') {
    const { summary } = result;
    return summary.breakdown.couldBuy > 0
      ? {
          kind: 'answer',
          post: summary.post,
          couldBuy: summary.breakdown.couldBuy,
          engaged: summary.counts.engaged
        }
      : { kind: 'none', post: summary.post, engaged: summary.counts.engaged };
  }
  return { kind: 'pending', post: result.outcome === 'running' ? result.post : null };
}

/** The 1200 by 630 cover a shared post shows on X: its answer, or the question until there is one. */
export async function renderShareImage(postID: string): Promise<ImageResponse> {
  const [result, fonts] = await Promise.all([getPublicResult(postID), getCardFonts()]);
  const cover = getCover(result);
  const photo =
    cover.kind !== 'site' && cover.post !== null
      ? await getAuthorPhoto(cover.post.authorImageURL)
      : '';
  return new ImageResponse(<CoverCard cover={cover} photo={photo} />, { ...shareImageSize, fonts });
}

/** The 1200 by 630 card the home page shows when shared. */
export async function renderBrandImage(): Promise<ImageResponse> {
  return new ImageResponse(<CoverCard cover={{ kind: 'site' }} photo="" />, {
    ...shareImageSize,
    fonts: await getCardFonts()
  });
}
