import 'server-only';
import type { Api } from '@cargo-ai/api';
import type { CRMConnector, CRMUser } from './crm.types';

export type OwnerNames = ReadonlyMap<string, string>;

const crmIntegrationSlugs = ['hubspot', 'salesforce'];
const cacheMilliseconds = 10 * 60 * 1000;

let cached: { loadedAt: number; ownerNames: Promise<OwnerNames> } | null = null;

export function parseOwnerNames(results: CRMUser[]): OwnerNames {
  return new Map(
    results.map((result) => [result.value, result.label.replace(/\s*\([^)]*\)\s*$/, '').trim()])
  );
}

export async function findCRMConnector(api: Api): Promise<CRMConnector | null> {
  const { connectors } = await api.connection.connector.list({});
  const crmConnector = connectors.find((connector) =>
    crmIntegrationSlugs.includes(connector.integrationSlug)
  );
  return crmConnector !== undefined ? crmConnector : null;
}

export async function listCRMUsers(api: Api, connectorUUID: string): Promise<CRMUser[]> {
  const { results } = await api.connection.connector.autocomplete({
    connectorUuid: connectorUUID,
    slug: 'listUsers',
    params: {}
  });
  return results;
}

async function fetchOwnerNames(api: Api): Promise<OwnerNames> {
  const crmConnector = await findCRMConnector(api);
  if (crmConnector === null) return new Map();
  return parseOwnerNames(await listCRMUsers(api, crmConnector.uuid));
}

export function loadOwnerNames(api: Api, now: number = Date.now()): Promise<OwnerNames> {
  if (cached === null || now - cached.loadedAt > cacheMilliseconds) {
    const ownerNames = fetchOwnerNames(api).catch(() => new Map<string, string>());
    cached = { loadedAt: now, ownerNames };
  }
  return cached.ownerNames;
}
