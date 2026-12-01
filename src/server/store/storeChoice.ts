import 'server-only';
import { buildHostedApi } from '../cargo/hosted';
import { isTestFixtures } from '../fixturesMode';
import type { StoreChoice } from './resultStore.types';

export const MISSING_TOKEN_MESSAGE =
  'Lurka keeps results in the hosted workspace, so it needs CARGO_API_TOKEN.';

/**
 * The hosted workspace's Cargo meta, on CARGO_API_TOKEN. Files only for the unit tests and the
 * end-to-end suite's fixtures, which never call Cargo. Without the token, every call fails with
 * the reason.
 */
export function getStoreChoice(): StoreChoice {
  if (isTestFixtures() === true || process.env.NODE_ENV === 'test') return { kind: 'file' };
  return buildHostedApi() !== undefined
    ? { kind: 'cargo' }
    : { kind: 'refused', message: MISSING_TOKEN_MESSAGE };
}
