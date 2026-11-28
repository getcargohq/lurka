import type { Api } from '@cargo-ai/api';
import { describe, expect, it } from 'vitest';
import { createLiveCargoClient } from './client';
import { liveSchemaResult, liveWrittenMessage } from './messages/instructResults.fixtures';
import type { Row } from './queries/rows';

const now = new Date('2026-11-19T12:00:00.000Z');

const organizationRow: Row = {
  id: 'org-1',
  name: 'OS Test Message Co',
  website: 'ostestmessage.example',
  industry: 'Software',
  number_of_employees: 120
};

const eventRow: Row = {
  id: 'event-1',
  organization_id: 'org-1',
  contact_id: '',
  moment_slug: 'raised-money',
  summary: 'OS Test Message Co raised a Series A.',
  source_label: 'Funding',
  source_url: '',
  occurred_at: '2026-11-18T09:00:00.000Z'
};

function chooseRows(query: string, storedOrganizationRow: Row): Row[] {
  if (query.includes('organizations_with_stats')) return [storedOrganizationRow];
  if (query.includes('SELECT * FROM object.tiltly_feed_events')) return [eventRow];
  return [];
}

function buildFakeApi(executedActions: unknown[], storedOrganizationRow: Row): Api {
  return {
    oauth: { meta: { get: async () => undefined } },
    storage: {
      query: {
        execute: async ({ query }: { query: string }) => ({
          rows: chooseRows(query, storedOrganizationRow)
        })
      },
      model: {
        all: async () => ({
          models: [
            { slug: 'tiltly_company_state', uuid: 'company-state-model' },
            {
              uuid: 'funding-model',
              slug: 'tiltly_signal_fundraising',
              name: 'Funding',
              extractorSlug: 'listenFundraising',
              config: {}
            }
          ]
        })
      },
      record: { update: async () => ({ record: {} }), create: async () => ({ record: {} }) }
    },
    userManagement: {
      user: { getCurrent: async () => ({ user: { firstName: 'Camille', lastName: 'Martin' } }) }
    },
    workspaceManagement: {
      workspace: { getCurrent: async () => ({ workspace: { name: 'Northwind', uuid: 'ws-1' } }) }
    },
    connection: { connector: { list: async () => ({ connectors: [] }) } },
    orchestration: {
      action: {
        execute: async (payload: unknown) => {
          executedActions.push(payload);
          await new Promise((resolve) => setTimeout(resolve, 5));
          return liveSchemaResult;
        }
      }
    }
  } as unknown as Api;
}

function buildClient(
  storedOrganizationRow: Row = organizationRow,
  readQuery?: (query: string) => Promise<Row[]>
) {
  const executedActions: unknown[] = [];
  const client = createLiveCargoClient(
    buildFakeApi(executedActions, storedOrganizationRow),
    () => now,
    readQuery
  );
  return { client, executedActions };
}

describe('suggested message on the company page', () => {
  it('reading the company page never runs the AI step', async () => {
    const { client, executedActions } = buildClient();

    const detail = await client.getOrganization('org-1');

    expect(detail?.whyNow?.eventID).toBe('event-1');
    expect(detail?.suggestedMessage).toBeNull();
    expect(executedActions).toEqual([]);
  });

  it('two first writes at once run the AI step once', async () => {
    const { client, executedActions } = buildClient();

    const [first, second] = await Promise.all([
      client.writeFirstMessage('org-1'),
      client.writeFirstMessage('org-1')
    ]);

    expect(first).toEqual({ text: liveWrittenMessage, variantIndex: 0 });
    expect(second).toEqual(first);
    expect(executedActions).toHaveLength(1);
  });

  it('a first write returns the stored message without running the AI step', async () => {
    const { client, executedActions } = buildClient({
      ...organizationRow,
      suggested_message: 'Already written.',
      message_variant: 2
    });

    expect(await client.writeFirstMessage('org-1')).toEqual({
      text: 'Already written.',
      variantIndex: 2
    });
    expect(executedActions).toEqual([]);
  });
});

describe('cached reads', () => {
  it('pages read through the cache while writes read Cargo directly', async () => {
    const cachedQueries: string[] = [];
    const { client } = buildClient(organizationRow, async (query) => {
      cachedQueries.push(query);
      return [];
    });

    expect(await client.getOrganization('org-1')).toBeNull();
    expect(cachedQueries.length).toBeGreaterThan(0);

    const queriesBeforeWrite = cachedQueries.length;
    expect(await client.writeFirstMessage('org-1')).toEqual({
      text: liveWrittenMessage,
      variantIndex: 0
    });
    expect(cachedQueries).toHaveLength(queriesBeforeWrite);
  });
});

describe('cached read keys', () => {
  it('two Today loads 35 seconds apart ask the cache the same queries', async () => {
    const queriesByLoad: string[][] = [[], []];
    const loadTimes = [new Date('2026-11-19T12:00:05.120Z'), new Date('2026-11-19T12:00:40.870Z')];
    for (const [index, loadTime] of loadTimes.entries()) {
      const client = createLiveCargoClient(
        buildFakeApi([], organizationRow),
        () => loadTime,
        async (query) => {
          queriesByLoad[index]?.push(query);
          return chooseRows(query, organizationRow);
        }
      );
      await client.getToday();
    }

    expect(queriesByLoad[0]?.some((query) => query.includes('2026-11-19'))).toBe(true);
    expect(queriesByLoad[1]).toEqual(queriesByLoad[0]);
  });
});
