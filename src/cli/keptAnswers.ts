import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { zodKeptAnswer } from '../lib/validators';
import type { CheckEngine, KeptAnswer } from '../types';

/** A kept answer is reused for a day: after that, people have engaged since. */
const KEPT_MILLISECONDS = 24 * 60 * 60 * 1000;

/**
 * The answer this machine kept for the post, when it is recent and sorted for the same buyers,
 * so `--emails` after a check looks people up without sorting everyone again.
 */
export async function getKeptAnswer(
  folder: string,
  engine: CheckEngine,
  postID: string,
  sellsTo: string | null
): Promise<KeptAnswer | null> {
  try {
    const parsed = zodKeptAnswer.safeParse(
      JSON.parse(await readFile(getKeptFile(folder, engine, postID), 'utf8'))
    );
    if (parsed.success === false) return null;
    const kept = parsed.data;
    const age = Date.now() - new Date(kept.keptAt).getTime();
    if (Number.isNaN(age) === true || age > KEPT_MILLISECONDS) return null;
    if (sellsTo !== null && sellsTo !== kept.analysis.sellsTo) return null;
    return kept;
  } catch {
    return null;
  }
}

export async function keepAnswer(
  folder: string,
  engine: CheckEngine,
  kept: KeptAnswer
): Promise<void> {
  await mkdir(folder, { recursive: true });
  await writeFile(getKeptFile(folder, engine, kept.analysis.post.postID), JSON.stringify(kept));
}

function getKeptFile(folder: string, engine: CheckEngine, postID: string): string {
  return join(folder, `${engine.kind}-${postID}.json`);
}
