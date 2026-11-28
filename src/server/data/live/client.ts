import 'server-only';
import type { Api } from '@cargo-ai/api';
import type { CargoClient } from '../client.types';
import { createConnectorPicks } from './connectors/connectorPicks';
import { createSlackDestinations } from './connectors/slackDestinations';
import { createCRMCompanies } from './crm/crmCompanies';
import { createLiveMessages } from './messages/messages';
import { loadModelUuid } from './modelUuids';
import { createPersonalDailyListWrites } from './notification/personalDailyList';
import type { Row } from './queries/rows';
import { withUnifiedSources } from './queries/unifiedSources';
import { createLiveReads, roundDownForCachedReads } from './reads';
import { createSignalModels } from './signals/signalModels';
import { createLiveWrites } from './writes/createLiveWrites';

export function createLiveCargoClient(
  api: Api,
  getNow: () => Date = () => new Date(),
  readQuery?: (query: string) => Promise<Row[]>
): CargoClient {
  async function runQuery(query: string): Promise<Row[]> {
    const result = await api.storage.query.execute({ query: withUnifiedSources(query) });
    return result.rows;
  }

  const freshReads = createLiveReads(api, getNow, runQuery);
  const reads =
    readQuery !== undefined
      ? createLiveReads(
          api,
          () => roundDownForCachedReads(getNow()),
          (query) => readQuery(withUnifiedSources(query))
        )
      : freshReads;
  return {
    ...reads,
    ...createLiveWrites({
      api,
      runQuery,
      getSettings: freshReads.getSettings,
      crmCompanies: createCRMCompanies(api),
      findOrganization: freshReads.findOrganization,
      getNow
    }),
    ...createSignalModels(api, getNow),
    ...createPersonalDailyListWrites(api),
    ...createConnectorPicks(api),
    ...createSlackDestinations(api),
    ...createLiveMessages({
      api,
      runQuery,
      getOrganization: freshReads.getOrganization,
      getSettings: freshReads.getSettings,
      getModelUUID: (slug) => loadModelUuid(api, slug, getNow().getTime())
    })
  };
}
