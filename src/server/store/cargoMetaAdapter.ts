import 'server-only';
import { zodMetaBulk, zodMetaEntry, zodMetaWritten } from '../../lib/validators';
import type {
  HttpMetaAdapterOptions,
  MetaAdapter,
  MetaEntry,
  MetaWriteOptions,
  MetaWriteOutcome
} from './cargoMetaStore.types';
import { ResultStoreError } from './resultStoreError';

/** Keys per bulk read of Cargo's workspace meta. */
export const metaBulkLimit = 100;

const defaultTimeoutMilliseconds = 8000;

/**
 * Cargo's workspace meta over its REST routes, as the hosted workspace's own keys:
 * - `GET /v1/workspaceManagement/meta/{key}`: `{ value, version }`, or 404 when missing or expired;
 * - `PUT` on the same path: `{ value, ifVersion?, expiresInSeconds? }`, answering
 *   `{ value, version }`, or 409 when the version moved. `ifVersion: 0` writes only where the key
 *   is missing or expired, and a write without `expiresInSeconds` clears the expiry;
 * - `POST /v1/workspaceManagement/meta/getBulk` with `{ keys }` (1 to 100): `{ entries }`,
 *   missing and expired keys left out;
 * - `DELETE` on the key's path.
 * Every route and shape the store relies on is here, so moving to the API client's own methods
 * changes this file only.
 */
export function createHttpMetaAdapter(options: HttpMetaAdapterOptions): MetaAdapter {
  const send = options.fetch !== undefined ? options.fetch : fetch;
  const timeout =
    options.timeoutMilliseconds !== undefined
      ? options.timeoutMilliseconds
      : defaultTimeoutMilliseconds;
  const base = `${options.baseURL.replace(/\/+$/, '')}/v1/workspaceManagement/meta`;
  const headers: Record<string, string> = {
    authorization: `Bearer ${options.token}`,
    'content-type': 'application/json'
  };
  if (options.workspaceUuid !== undefined) {
    headers['selected-workspace-uuid'] = options.workspaceUuid;
  }

  const call = async (
    label: string,
    url: string,
    init: { method: string; body?: string }
  ): Promise<{ status: number; body: unknown }> => {
    try {
      const response = await send(url, {
        ...init,
        headers,
        cache: 'no-store',
        signal: AbortSignal.timeout(timeout)
      });
      const text = await response.text();
      return { status: response.status, body: parseJson(text) };
    } catch (error) {
      const reason =
        error instanceof Error && error.name === 'TimeoutError'
          ? `no answer within ${timeout} ms`
          : error instanceof Error
            ? error.message
            : String(error);
      throw getLoggedError(`Cargo meta ${label} failed: ${reason}`);
    }
  };

  const keyURL = (key: string) => `${base}/${encodeURIComponent(key)}`;

  return {
    get: async (key): Promise<MetaEntry | null> => {
      const answer = await call(`GET ${key}`, keyURL(key), { method: 'GET' });
      if (answer.status === 404) return null;
      const parsed = zodMetaEntry.safeParse(answer.body);
      if (answer.status !== 200 || parsed.success === false) {
        throw getLoggedError(`Cargo meta GET ${key} answered HTTP ${answer.status}.`);
      }
      return parsed.data;
    },
    getBulk: async (keys) => {
      if (keys.length === 0) return new Map();
      if (keys.length > metaBulkLimit) {
        throw getLoggedError(`Cargo meta reads at most ${metaBulkLimit} keys at once.`);
      }
      const answer = await call(`bulk read from ${keys[0]}`, `${base}/getBulk`, {
        method: 'POST',
        body: JSON.stringify({ keys })
      });
      const parsed = zodMetaBulk.safeParse(answer.body);
      if (answer.status !== 200 || parsed.success === false) {
        throw getLoggedError(`Cargo meta bulk read answered HTTP ${answer.status}.`);
      }
      return new Map(
        parsed.data.entries.map((entry) => [
          entry.key,
          { value: entry.value, version: entry.version }
        ])
      );
    },
    set: async (key, value, writeOptions: MetaWriteOptions): Promise<MetaWriteOutcome> => {
      const body: Record<string, unknown> = { value };
      if (writeOptions.ifVersion !== undefined) body.ifVersion = writeOptions.ifVersion;
      if (writeOptions.expiresInSeconds !== undefined) {
        body.expiresInSeconds = writeOptions.expiresInSeconds;
      }
      const answer = await call(`PUT ${key}`, keyURL(key), {
        method: 'PUT',
        body: JSON.stringify(body)
      });
      if (answer.status === 409) return { outcome: 'versionMismatch' };
      const parsed = zodMetaWritten.safeParse(answer.body);
      if (answer.status !== 200 || parsed.success === false) {
        throw getLoggedError(`Cargo meta PUT ${key} answered HTTP ${answer.status}.`);
      }
      return { outcome: 'written', version: parsed.data.version };
    },
    remove: async (key) => {
      const answer = await call(`DELETE ${key}`, keyURL(key), { method: 'DELETE' });
      if (answer.status !== 200 && answer.status !== 204 && answer.status !== 404) {
        throw getLoggedError(`Cargo meta DELETE ${key} answered HTTP ${answer.status}.`);
      }
    }
  };
}

function getLoggedError(message: string): ResultStoreError {
  console.error(message);
  return new ResultStoreError(message);
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}
