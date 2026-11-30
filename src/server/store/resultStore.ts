import 'server-only';
import { getCargoApiURL, getHostedToken, getHostedWorkspaceUuid } from '../cargo/settings';
import { isTestFixtures } from '../fixturesMode';
import { createHttpMetaAdapter } from './cargoMetaAdapter';
import { createCargoResultStore } from './cargoResultStore';
import { createFileResultStore } from './fileResultStore';
import type { ResultStore, StoreChoice } from './resultStore.types';
import { ResultStoreError } from './resultStoreError';

const missingTokenMessage =
  'Lurka keeps results in the hosted workspace, so it needs CARGO_API_TOKEN.';

/**
 * The hosted workspace's Cargo meta, on CARGO_API_TOKEN. Files only for the unit tests and the
 * end-to-end suite's fixtures, which never call Cargo. Without the token, every call fails with
 * the reason.
 */
export function getStoreChoice(): StoreChoice {
  if (isTestFixtures() === true || process.env.NODE_ENV === 'test') return { kind: 'file' };
  const token = getHostedToken();
  if (token === undefined) return { kind: 'refused', message: missingTokenMessage };
  return {
    kind: 'cargo',
    connection: { baseURL: getCargoApiURL(), token, workspaceUuid: getHostedWorkspaceUuid() }
  };
}

/** A store that fails every call with `message`, so a misconfigured server says why at once. */
function createRefusingStore(message: string): ResultStore {
  const refuse = async (): Promise<never> => {
    console.error(message);
    throw new ResultStoreError(message);
  };
  return {
    get: refuse,
    getMany: refuse,
    write: refuse,
    remove: refuse,
    claim: refuse,
    count: refuse,
    prepend: refuse,
    enqueue: refuse,
    startNext: refuse,
    release: refuse
  };
}

export function createResultStore(choice: StoreChoice): ResultStore {
  if (choice.kind === 'cargo') {
    return createCargoResultStore(createHttpMetaAdapter(choice.connection));
  }
  if (choice.kind === 'refused') return createRefusingStore(choice.message);
  return createFileResultStore();
}

const shared: { store: ResultStore | null } = { store: null };

export function getResultStore(): ResultStore {
  if (shared.store === null) shared.store = createResultStore(getStoreChoice());
  return shared.store;
}
