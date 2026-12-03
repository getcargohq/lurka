'use server';

import { getBuyCreditsURL } from '../data/workspaceData';

/** Cargo's buy page for the click, with a token when Cargo mints one. */
export async function getBuyCreditsLink(): Promise<string> {
  return getBuyCreditsURL();
}
