import { writeFile } from 'node:fs/promises';
import { ImageResponse } from 'next/og';
import { getCardFonts } from '../../src/server/og/cardFonts';
import { X_BANNER_SIZE, XBanner } from '../../src/server/og/xBanner';

/** Draws the bot account's header on X to a PNG. Usage: npm run x-banner -- <output.png> */
async function main(): Promise<void> {
  const output = process.argv[2];
  if (output === undefined) throw new Error('Usage: npm run x-banner -- <output.png>');
  const image = new ImageResponse(<XBanner />, { ...X_BANNER_SIZE, fonts: await getCardFonts() });
  await writeFile(output, Buffer.from(await image.arrayBuffer()));
  console.info(`Wrote ${output}`);
}

await main();
