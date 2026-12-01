import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const FONT_FOLDER = join(process.cwd(), 'node_modules/@fontsource/inter/files');
const MONO_FOLDER = join(process.cwd(), 'node_modules/@fontsource/source-code-pro/files');

/** The fonts every card is drawn with: Inter for text, Source Code Pro for window labels. */
export async function getCardFonts() {
  const [regular, semibold, mono] = await Promise.all([
    readFile(join(FONT_FOLDER, 'inter-latin-400-normal.woff')),
    readFile(join(FONT_FOLDER, 'inter-latin-600-normal.woff')),
    readFile(join(MONO_FOLDER, 'source-code-pro-latin-400-normal.woff'))
  ]);
  return [
    { name: 'Inter', data: regular, weight: 400 as const, style: 'normal' as const },
    { name: 'Inter', data: semibold, weight: 600 as const, style: 'normal' as const },
    { name: 'Source Code Pro', data: mono, weight: 400 as const, style: 'normal' as const }
  ];
}
