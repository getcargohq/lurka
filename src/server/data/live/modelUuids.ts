import 'server-only';
import type { Api } from '@cargo-ai/api';

const cacheMilliseconds = 10 * 60 * 1000;

type CachedModels = { loadedAt: number; uuidsBySlug: Promise<Map<string, string>> };

/**
 * Kept per API client, which is built for one person and one workspace: a
 * cache shared by every client handed one workspace's model ids to another.
 */
const cachedByApi = new WeakMap<Api, CachedModels>();

async function fetchModelUuids(api: Api): Promise<Map<string, string>> {
  const { models } = await api.storage.model.all();
  return new Map(models.map((model) => [model.slug, model.uuid]));
}

function loadModelUuids(api: Api, now: number): Promise<Map<string, string>> {
  const cached = cachedByApi.get(api);
  if (cached !== undefined && now - cached.loadedAt <= cacheMilliseconds) return cached.uuidsBySlug;
  const uuidsBySlug = fetchModelUuids(api);
  const entry = { loadedAt: now, uuidsBySlug };
  cachedByApi.set(api, entry);
  uuidsBySlug.catch(() => {
    if (cachedByApi.get(api) === entry) cachedByApi.delete(api);
  });
  return uuidsBySlug;
}

export function forgetModelUuids(api: Api): void {
  cachedByApi.delete(api);
}

export async function loadModelUuid(api: Api, slug: string, now: number): Promise<string> {
  const uuid = (await loadModelUuids(api, now)).get(slug);
  if (uuid !== undefined) return uuid;
  forgetModelUuids(api);
  throw new Error(`The Cargo model ${slug} is missing. Deploy the Cargo project.`);
}
