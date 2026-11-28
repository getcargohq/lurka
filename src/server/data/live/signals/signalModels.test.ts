import type { Api } from '@cargo-ai/api';
import { describe, expect, it } from 'vitest';
import { buildDefaultSignalDraft, emptySignalFilters } from '../../../../lib/signals';
import { createSignalModels } from './signalModels';

type StoredModel = {
  uuid: string;
  slug: string;
  name: string;
  extractorSlug: string;
  config: Record<string, unknown>;
  additionalColumns?: { slug: string }[];
};

const workspaceModels: StoredModel[] = [
  {
    uuid: 'organizations-uuid',
    slug: 'tiltly_organizations',
    name: 'orgs',
    extractorSlug: 'defineAccount',
    config: {}
  },
  {
    uuid: 'contacts-uuid',
    slug: 'tiltly_contacts',
    name: 'contacts',
    extractorSlug: 'defineContact',
    config: {}
  }
];

function buildApi(options: { hasSignalsConnector: boolean; models?: StoredModel[] }) {
  const models = [...workspaceModels, ...(options.models !== undefined ? options.models : [])];
  const calls: { endpoint: string; payload: unknown }[] = [];
  const api = {
    connection: {
      connector: {
        list: async () => ({
          connectors: options.hasSignalsConnector
            ? [{ uuid: 'signals-connector', integrationSlug: 'cargoSignals' }]
            : [{ uuid: 'hubspot-connector', integrationSlug: 'hubspot' }]
        }),
        create: async (payload: Record<string, unknown>) => {
          calls.push({ endpoint: 'connector.create', payload });
          return { connector: { uuid: 'new-connector' }, dataset: { uuid: 'new-signals-dataset' } };
        }
      }
    },
    storage: {
      column: {
        create: async (payload: { modelUuid: string; column: { slug: string } }) => {
          calls.push({ endpoint: 'column.create', payload: payload.column.slug });
        }
      },
      dataset: {
        all: async () => ({
          datasets: [
            { uuid: 'native-dataset', kind: 'native' },
            { uuid: 'signals-dataset', kind: 'connector', connectorUuid: 'signals-connector' }
          ]
        })
      },
      model: {
        all: async () => ({ models }),
        get: async (uuid: string) => {
          const model = models.find((candidate) => candidate.uuid === uuid);
          if (model === undefined) throw new Error('not found');
          return { model: { additionalColumns: [], ...model } };
        },
        create: async (payload: Omit<StoredModel, 'uuid'> & { datasetUuid: string }) => {
          calls.push({ endpoint: 'create', payload });
          const model = { ...payload, uuid: `model-${models.length}`, additionalColumns: [] };
          models.push(model);
          return { model };
        },
        update: async (payload: {
          uuid: string;
          name?: string;
          config?: Record<string, unknown>;
        }) => {
          calls.push({ endpoint: 'update', payload });
          const model = models.find((candidate) => candidate.uuid === payload.uuid);
          if (model !== undefined && payload.config !== undefined) model.config = payload.config;
          if (model !== undefined && payload.name !== undefined) model.name = payload.name;
          return { model };
        },
        remove: async (uuid: string) => {
          calls.push({ endpoint: 'remove', payload: uuid });
          models.splice(
            models.findIndex((candidate) => candidate.uuid === uuid),
            1
          );
        }
      }
    }
  } as unknown as Api;
  return { api, calls };
}

const now = () => new Date('2026-11-22T08:00:00.000Z');

describe('signal models', () => {
  it('creates a Cargo Signals model in the connector dataset and lists it back', async () => {
    const { api, calls } = buildApi({ hasSignalsConnector: true });
    const signals = await createSignalModels(api, now).saveSignal(
      { ...buildDefaultSignalDraft('fundraising'), name: 'Seed rounds' },
      null
    );

    expect(calls[0]).toMatchObject({
      endpoint: 'create',
      payload: {
        name: 'Tiltly: Seed rounds',
        datasetUuid: 'signals-dataset',
        extractorSlug: 'listenFundraising',
        slug: expect.stringMatching(/^tiltly_signal_fundraising_[0-9a-f]{6}$/)
      }
    });
    expect(calls.slice(1)).toEqual([
      { endpoint: 'column.create', payload: 'company_domain' },
      { endpoint: 'column.create', payload: 'company_linkedin_url' },
      {
        endpoint: 'update',
        payload: expect.objectContaining({
          unification: expect.objectContaining({
            type: 'accountEvent',
            uniqueColumns: expect.arrayContaining([
              { slug: 'computed__company_domain', reference: 'domain' }
            ])
          })
        })
      }
    ]);
    expect(signals).toEqual([
      { ...buildDefaultSignalDraft('fundraising'), name: 'Seed rounds', id: 'model-2' }
    ]);
  });

  it('unifies job changes as account events too', async () => {
    const { api, calls } = buildApi({ hasSignalsConnector: true });
    await createSignalModels(api, now).saveSignal(
      { ...buildDefaultSignalDraft('jobChanges'), reach: 'watchlist' },
      null
    );

    expect(calls[3]).toMatchObject({
      endpoint: 'update',
      payload: { unification: { source: 'custom', type: 'accountEvent' } }
    });
  });

  it('adds Cargo Signals back when the workspace removed it', async () => {
    const { api, calls } = buildApi({ hasSignalsConnector: false });

    await createSignalModels(api, now).saveSignal(buildDefaultSignalDraft('fundraising'), null);

    expect(calls[0]).toEqual({
      endpoint: 'connector.create',
      payload: { name: 'Cargo Signals', slug: 'cargo_signals', integrationSlug: 'cargoSignals' }
    });
    expect(calls[1]).toMatchObject({
      endpoint: 'create',
      payload: { datasetUuid: 'new-signals-dataset' }
    });
  });

  it('edits a signal it built and refuses one it did not', async () => {
    const { api, calls } = buildApi({
      hasSignalsConnector: true,
      models: [
        {
          uuid: 'ours',
          slug: 'tiltly_signal_job_offers_abc123',
          name: 'Tiltly: Hiring',
          extractorSlug: 'listenJobOffers',
          config: {},
          additionalColumns: [{ slug: 'company_domain' }]
        },
        {
          uuid: 'theirs',
          slug: 'rodz_job_offers',
          name: 'Job offers',
          extractorSlug: 'listenJobOffers',
          config: {}
        }
      ]
    });
    const models = createSignalModels(api, now);
    const draft = {
      ...buildDefaultSignalDraft('jobOffers'),
      name: 'Hiring RevOps',
      filters: { ...emptySignalFilters, jobTitles: ['revops'] }
    };

    const signals = await models.saveSignal(draft, 'ours');
    await expect(models.saveSignal(draft, 'theirs')).rejects.toThrow('only be changed in Cargo');
    await expect(models.removeSignal('theirs')).rejects.toThrow('only be changed in Cargo');

    expect(signals).toEqual([{ ...draft, id: 'ours' }]);
    // Saving also brings an older signal's company columns and unification up to date.
    expect(calls.map((call) => [call.endpoint, call.payload])).toEqual([
      ['update', expect.objectContaining({ name: 'Tiltly: Hiring RevOps' })],
      ['column.create', 'company_linkedin_url'],
      ['update', expect.objectContaining({ unification: expect.anything() })]
    ]);
  });

  it('keeps a signal on its kind', async () => {
    const { api } = buildApi({
      hasSignalsConnector: true,
      models: [
        {
          uuid: 'ours',
          slug: 'tiltly_signal_fundraising',
          name: 'Funding',
          extractorSlug: 'listenFundraising',
          config: {}
        }
      ]
    });

    await expect(
      createSignalModels(api, now).saveSignal(buildDefaultSignalDraft('techAdoption'), 'ours')
    ).rejects.toThrow('A signal keeps its kind.');
  });

  it('removes a signal it built', async () => {
    const { api } = buildApi({
      hasSignalsConnector: true,
      models: [
        {
          uuid: 'ours',
          slug: 'tiltly_signal_fundraising',
          name: 'Funding',
          extractorSlug: 'listenFundraising',
          config: {}
        }
      ]
    });

    expect(await createSignalModels(api, now).removeSignal('ours')).toEqual([]);
  });
});
