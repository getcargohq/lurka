import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import type { Cover } from '../../types';
import { getPublicResult } from '../data/publicResults';
import { getAuthorPhoto } from './authorPhoto';
import { CoverCard } from './coverCard';

export const shareImageSize = { width: 1200, height: 630 };

const fontFolder = join(process.cwd(), 'node_modules/@fontsource/inter/files');
const monoFolder = join(process.cwd(), 'node_modules/@fontsource/source-code-pro/files');

async function loadFonts() {
  const [regular, semibold, mono] = await Promise.all([
    readFile(join(fontFolder, 'inter-latin-400-normal.woff')),
    readFile(join(fontFolder, 'inter-latin-600-normal.woff')),
    readFile(join(monoFolder, 'source-code-pro-latin-400-normal.woff'))
  ]);
  return [
    { name: 'Inter', data: regular, weight: 400 as const, style: 'normal' as const },
    { name: 'Inter', data: semibold, weight: 600 as const, style: 'normal' as const },
    { name: 'Source Code Pro', data: mono, weight: 400 as const, style: 'normal' as const }
  ];
}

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
  const [result, fonts] = await Promise.all([getPublicResult(postID), loadFonts()]);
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
    fonts: await loadFonts()
  });
}
