import 'server-only';
import { createHash } from 'node:crypto';
import { cookies } from 'next/headers';
import type { LiveSessionOptions } from '../../../types';
import { buildCargoApi } from '../../cargo/client';
import type { CargoClient, CargoSession } from '../client.types';
import {
  hasRecentWrites,
  mergeRecentWrites,
  planRecentWriteParts
} from '../recentWrites/recentWriteStore';
import { decodeRecentWrites, encodeRecentWrites } from '../recentWrites/recentWritesCookie';
import { withRecentWrites } from '../recentWrites/withRecentWrites';
import { createLiveCargoClient } from './client';
import { forgetCachedQueries, runCachedQuery } from './queries/cachedQueries';

const recentWritesCookiePrefix = 'tiltly-recent-';
const recentWritesCookieLimit = 10;

async function readRecentWritesCookies(): Promise<string[]> {
  try {
    const cookieStore = await cookies();
    return cookieStore
      .getAll()
      .filter((cookie) => cookie.name.startsWith(recentWritesCookiePrefix))
      .map((cookie) => cookie.value);
  } catch {
    return [];
  }
}

function nameRecentWritesCookie(key: string): string {
  return `${recentWritesCookiePrefix}${createHash('sha256').update(key).digest('base64url').slice(0, 22)}`;
}

function forgettingCachedQueries(client: CargoClient): CargoClient {
  return {
    ...client,
    updateSettings: async (update) => {
      const settings = await client.updateSettings(update);
      forgetCachedQueries();
      return settings;
    },
    importRecords: async (recordImport) => {
      const result = await client.importRecords(recordImport);
      forgetCachedQueries();
      return result;
    }
  };
}

export async function openLiveSession({
  accessToken,
  workspaceUuid,
  cookieSecret
}: LiveSessionOptions): Promise<CargoSession> {
  const api = buildCargoApi(accessToken, workspaceUuid);
  const recentWritesSecret = `${cookieSecret}:${workspaceUuid}`;
  const openedAt = Date.now();
  const initialWrites = mergeRecentWrites(
    (await readRecentWritesCookies()).map((value) =>
      decodeRecentWrites(value, recentWritesSecret, openedAt)
    )
  );
  const readQuery =
    hasRecentWrites(initialWrites) === true
      ? undefined
      : (query: string) => runCachedQuery(accessToken, workspaceUuid, query);
  const session = withRecentWrites(
    forgettingCachedQueries(createLiveCargoClient(api, undefined, readQuery)),
    initialWrites
  );
  return {
    client: session.client,
    getResponseCookies: () => {
      const now = Date.now();
      const { kept, droppedKeys } = planRecentWriteParts(
        initialWrites,
        session.getRecentWrites(),
        recentWritesCookieLimit
      );
      const cookieAttributes = {
        path: '/',
        httpOnly: true,
        secure: true,
        sameSite: 'lax'
      } as const;
      return [
        ...kept.map((part) => ({
          ...cookieAttributes,
          name: nameRecentWritesCookie(part.key),
          value: encodeRecentWrites(part.writes, recentWritesSecret),
          maxAge: Math.max(1, Math.ceil((part.write.expiresAt - now) / 1000))
        })),
        ...droppedKeys.map((key) => ({
          ...cookieAttributes,
          name: nameRecentWritesCookie(key),
          value: '',
          maxAge: 0
        }))
      ];
    }
  };
}
