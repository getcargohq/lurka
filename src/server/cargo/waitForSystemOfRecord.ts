import 'server-only';
import { type Api, determineIfIsFetcherError } from '@cargo-ai/api';
import { workspaceConfig } from '../../lib/lurkaConfig';
import type { WaitOptions } from './waitForSystemOfRecord.types';

export class SystemOfRecordNotReadyError extends Error {
  constructor() {
    super('Your Cargo workspace is still being set up. Try again in a minute.');
    this.name = 'SystemOfRecordNotReadyError';
  }
}

/** Workspaces whose system of record answered on this instance: it never goes away once set up. */
const readyWorkspaces = new Set<string>();

/** Whether Cargo refused because the workspace has no system of record yet (404 `clientNotFound`). */
export function checkIsSystemOfRecordMissing(error: unknown): boolean {
  return (
    determineIfIsFetcherError(error) === true &&
    error.type === 'RequestError' &&
    error.reason === 'clientNotFound'
  );
}

function waitFor(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/**
 * Resolves once the workspace's system of record answers a query. A new workspace gets one about a
 * minute after it is created; anything written to it before then is refused or lost, so the
 * app deploys its model and writes rows only after this.
 */
export async function waitForSystemOfRecord(
  api: Api,
  workspaceUuid: string,
  options: WaitOptions = {}
): Promise<void> {
  if (readyWorkspaces.has(workspaceUuid) === true) return;
  const sleep = options.sleep !== undefined ? options.sleep : waitFor;
  const getNow = options.now !== undefined ? options.now : Date.now;
  const step = workspaceConfig.systemOfRecordWaitStepMilliseconds;
  const giveUpAt = getNow() + workspaceConfig.systemOfRecordWaitMilliseconds;
  for (;;) {
    try {
      await api.storage.query.execute({ query: 'select 1' });
      readyWorkspaces.add(workspaceUuid);
      return;
    } catch (error) {
      if (checkIsSystemOfRecordMissing(error) === false) throw error;
    }
    if (getNow() + step > giveUpAt) throw new SystemOfRecordNotReadyError();
    await sleep(step);
  }
}
