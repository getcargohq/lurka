import type { Api } from '@cargo-ai/api';
import { describe, expect, it } from 'vitest';
import { createLiveCargoClient } from './client';

const cargoQueryLimit = 10_000;
const safetyMargin = 500;

function buildRecordingApi(queries: string[]): Api {
  return {
    oauth: { meta: { get: async () => undefined } },
    storage: {
      query: {
        execute: async ({ query }: { query: string }) => {
          queries.push(query);
          return { rows: [] };
        }
      },
      model: { all: async () => ({ models: [] }) },
      dataset: { all: async () => ({ datasets: [] }) }
    },
    userManagement: {
      user: { getCurrent: async () => ({ user: { firstName: 'Ada', lastName: 'Lee' } }) }
    },
    workspaceManagement: {
      workspace: { getCurrent: async () => ({ workspace: { uuid: 'workspace', name: 'Acme' } }) }
    },
    connection: {
      connector: {
        list: async () => ({ connectors: [] }),
        autocomplete: async () => ({ results: [] })
      }
    }
  } as unknown as Api;
}

describe('the queries the app sends Cargo', () => {
  it('stay inside the length Cargo accepts, with room for long searches and score rules', async () => {
    const queries: string[] = [];
    const client = createLiveCargoClient(buildRecordingApi(queries));

    await client.getToday();
    await client.listOrganizations({
      view: 'all',
      search: '',
      scoreBand: 'any',
      industry: '',
      sortBy: 'organizationScore',
      sortDirection: 'descending',
      limit: 20,
      offset: 0,
      pageNumber: 1
    });
    await client.getOrganization('account-1');
    await client.listContacts({ view: 'all', search: '', limit: 20, offset: 0, pageNumber: 1 });

    expect(queries.length).toBeGreaterThan(5);
    for (const query of queries) {
      expect(query.length).toBeLessThan(cargoQueryLimit - safetyMargin);
    }
  });
});
