import 'server-only';
import { buildHostedApi } from '../cargo/hosted';
import { createApiMetaAdapter } from './cargoMetaAdapter';
import { createCargoResultStore } from './cargoResultStore';
import { createFileResultStore } from './fileResultStore';
import type { ResultStore, StoreChoice } from './resultStore.types';
import { ResultStoreError } from './resultStoreError';
import { getStoreChoice, MISSING_TOKEN_MESSAGE } from './storeChoice';

const SHARED: { store: ResultStore | null } = { store: null };

export function getResultStore(): ResultStore {
  if (SHARED.store === null) SHARED.store = createResultStore(getStoreChoice());
  return SHARED.store;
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

function createResultStore(choice: StoreChoice): ResultStore {
  if (choice.kind === 'cargo') {
    const api = buildHostedApi();
    if (api === undefined) return createRefusingStore(MISSING_TOKEN_MESSAGE);
    return createCargoResultStore(createApiMetaAdapter(api));
  }
  if (choice.kind === 'refused') return createRefusingStore(choice.message);
  return createFileResultStore();
}
