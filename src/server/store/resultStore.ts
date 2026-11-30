import 'server-only';
import { getCargoApiURL, getHostedToken, getHostedWorkspaceUuid } from '../cargo/settings';
import { isTestFixtures } from '../fixturesMode';
import { createHttpMetaAdapter } from './cargoMetaAdapter';
import { createCargoResultStore } from './cargoResultStore';
import { createFileResultStore } from './fileResultStore';
import { createRedisResultStore, ResultStoreError } from './redisResultStore';
import type { ResultStore, StoreChoice } from './resultStore.types';

const missingCargoTokenMessage =
  'LURKA_STORE=cargo keeps results in the hosted workspace, so it needs CARGO_API_TOKEN.';

const missingRedisMessage =
  'Lurka needs Redis in production: set KV_REST_API_URL and KV_REST_API_TOKEN (added by a Vercel KV or Upstash store) or UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN. Files are not kept on a serverless instance, so results would be lost and the daily caps not enforced.';

function getSetting(name: string): string {
  const value = process.env[name];
  return value !== undefined ? value.trim() : '';
}

/**
 * The hosted workspace's Cargo meta when LURKA_STORE is `cargo`. Otherwise Redis when its URL
 * and token are set (Vercel's names first, then Upstash's), the cache folder otherwise.
 * Production refuses the folder, except for the end-to-end suite's fixtures.
 */
export function getStoreChoice(): StoreChoice {
  if (getSetting('LURKA_STORE') === 'cargo') {
    const token = getHostedToken();
    if (token === undefined) return { kind: 'refused', message: missingCargoTokenMessage };
    return {
      kind: 'cargo',
      connection: { baseURL: getCargoApiURL(), token, workspaceUuid: getHostedWorkspaceUuid() }
    };
  }
  const schemes = [
    { url: 'KV_REST_API_URL', token: 'KV_REST_API_TOKEN' },
    { url: 'UPSTASH_REDIS_REST_URL', token: 'UPSTASH_REDIS_REST_TOKEN' }
  ];
  for (const scheme of schemes) {
    const url = getSetting(scheme.url);
    const token = getSetting(scheme.token);
    if (url !== '' && token !== '') return { kind: 'redis', connection: { url, token } };
    if (url !== '' || token !== '') {
      return {
        kind: 'refused',
        message: `${scheme.url} and ${scheme.token} must be set together; only one of them is.`
      };
    }
  }
  if (process.env.NODE_ENV === 'production' && isTestFixtures() === false) {
    return { kind: 'refused', message: missingRedisMessage };
  }
  return { kind: 'file' };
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
  if (choice.kind === 'redis') return createRedisResultStore(choice.connection);
  if (choice.kind === 'refused') return createRefusingStore(choice.message);
  return createFileResultStore();
}

const shared: { store: ResultStore | null } = { store: null };

export function getResultStore(): ResultStore {
  if (shared.store === null) shared.store = createResultStore(getStoreChoice());
  return shared.store;
}
