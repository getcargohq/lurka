import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { listStateFiles } from './stateFiles';

const CDK_PACKAGE = 'node_modules/@cargo-ai/cdk/package.json';

/**
 * A hash of what a deploy would declare, computed when the app builds and compared with the
 * one stored after the workspace's last deploy.
 */
export async function computeStateVersion(root: string): Promise<string> {
  const hash = createHash('sha256');
  for (const file of [...(await listStateFiles(root)), CDK_PACKAGE]) {
    hash.update(file);
    hash.update('\0');
    hash.update(await readFile(join(root, file)));
    hash.update('\0');
  }
  return hash.digest('hex').slice(0, 16);
}
