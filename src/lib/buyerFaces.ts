import { getStringSeed } from './pixelArt';

/** Faces shown for people who could buy before the rest become "+N". */
export const FACES_SHOWN = 17;

/** The made-up faces for a post's buyers: the same on the reading page and on the answer. */
export function getBuyerSeeds(postID: string, count: number): number[] {
  return Array.from({ length: count }, (_, index) => getBuyerSeed(postID, index));
}

export function getBuyerSeed(postID: string, index: number): number {
  return getStringSeed(`${postID}:buyer:${index}`);
}

/** Few buyers get big faces, a crowd gets a wall of small ones, so the window never looks empty. */
export function getFaceSize(count: number): string {
  if (count <= 4) return 'size-12';
  if (count <= 10) return 'size-9';
  return 'size-7';
}
