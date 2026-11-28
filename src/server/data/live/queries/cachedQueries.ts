import 'server-only';
import { cacheLife, cacheTag, revalidateTag } from 'next/cache';
import { buildCargoApi } from '../../../cargo/client';
import type { Row } from './rows';

const cachedQueriesTag = 'cargo-queries';

export async function runCachedQuery(
  accessToken: string,
  workspaceUuid: string,
  query: string
): Promise<Row[]> {
  'use cache';
  cacheLife({ stale: 30, revalidate: 10, expire: 30 });
  cacheTag(cachedQueriesTag);
  const result = await buildCargoApi(accessToken, workspaceUuid).storage.query.execute({ query });
  return result.rows;
}

export function forgetCachedQueries(): void {
  revalidateTag(cachedQueriesTag, { expire: 0 });
}
