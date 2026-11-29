import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { getPublicResult } from '../data/publicResults';
import { getAuthorPhoto } from './authorPhoto';
import { BrandCard } from './brandCard';
import { ShareCard } from './shareCard';

export const shareImageSize = { width: 1200, height: 630 };

const fontFolder = join(process.cwd(), 'node_modules/@fontsource/inter/files');

async function loadFonts() {
  const [regular, semibold] = await Promise.all([
    readFile(join(fontFolder, 'inter-latin-400-normal.woff')),
    readFile(join(fontFolder, 'inter-latin-600-normal.woff'))
  ]);
  return [
    { name: 'Inter', data: regular, weight: 400 as const, style: 'normal' as const },
    { name: 'Inter', data: semibold, weight: 600 as const, style: 'normal' as const }
  ];
}

/** The 1200 by 630 card a shared answer shows on X. */
export async function renderShareImage(postID: string): Promise<ImageResponse> {
  const [result, fonts] = await Promise.all([getPublicResult(postID), loadFonts()]);
  if (result.outcome !== 'done')
    return new ImageResponse(<BrandCard />, { ...shareImageSize, fonts });
  const photo = await getAuthorPhoto(result.summary.post.authorImageURL);
  return new ImageResponse(<ShareCard summary={result.summary} photo={photo} />, {
    ...shareImageSize,
    fonts
  });
}

/** The 1200 by 630 card the home page shows when shared. */
export async function renderBrandImage(): Promise<ImageResponse> {
  return new ImageResponse(<BrandCard />, { ...shareImageSize, fonts: await loadFonts() });
}
