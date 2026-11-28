import type { Api } from '@cargo-ai/api';
import { loadModelUuid } from '../modelUuids';
import { customColumnPrefix } from '../queries/columns';
import type { ModelSlug } from './writes.types';

export function buildModelUuidLoader(api: Api, getNow: () => Date) {
  return (slug: ModelSlug): Promise<string> => loadModelUuid(api, slug, getNow().getTime());
}

export function toCustomSlug(column: string): string {
  return column.startsWith(customColumnPrefix) === true
    ? column.slice(customColumnPrefix.length)
    : column;
}
