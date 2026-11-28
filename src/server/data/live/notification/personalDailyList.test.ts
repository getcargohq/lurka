import type { Api } from '@cargo-ai/api';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPersonalDailyListWrites, readPersonalDailyList } from './personalDailyList';

// Cargo refuses any other meta key.
const metaKeyPattern = /^[A-Za-z0-9._-]{1,128}$/;

const slackConnector = {
  uuid: 'slack-1',
  name: 'Slack',
  integrationSlug: 'slack',
  isDefault: true
};

function buildFakeApi(options: {
  subscription?: Record<string, unknown>;
  meta?: Record<string, unknown>;
  connectors?: Record<string, unknown>[];
}) {
  const meta: Record<string, unknown> = { project: { stateUuid: 'state-1', version: 'v1' } };
  Object.assign(meta, options.meta);
  const upserts: Record<string, unknown>[] = [];
  const api = {
    notification: {
      subscription: {
        get: async () => {
          if (options.subscription === undefined) {
            throw Object.assign(new Error('Not found'), { type: 'RequestError', status: 404 });
          }
          return { subscription: options.subscription };
        },
        upsert: async (payload: Record<string, unknown>) => {
          upserts.push(payload);
          return { subscription: { uuid: 'sub-1', ...payload } };
        }
      }
    },
    oauth: {
      meta: {
        get: async (key: string) => (key in meta ? meta[key] : null),
        set: async ({ key, value }: { key: string; value: unknown }) => {
          meta[key] = value;
        }
      }
    },
    connection: {
      connector: {
        list: async () => ({
          connectors: options.connectors !== undefined ? options.connectors : []
        }),
        autocomplete: async () => ({
          results: [{ value: 'C1', label: '#sales', parent: 'Channels' }]
        })
      }
    }
  } as unknown as Api;
  return { api, meta, upserts };
}

const subscription = {
  uuid: 'sub-1',
  isEnabled: true,
  timeZone: 'Europe/Paris',
  schedule: { type: 'daily', hour: 9 }
};

describe('reading the daily list', () => {
  it('is off at 07:00 by email for someone who never had one', async () => {
    const { api } = buildFakeApi({});

    expect(await readPersonalDailyList(api, 'state-1')).toEqual({
      isEnabled: false,
      hour: 7,
      timeZone: null,
      destination: { kind: 'email' }
    });
  });

  it('reads a Slack destination with the label kept beside it', async () => {
    const { api } = buildFakeApi({
      subscription: {
        ...subscription,
        action: {
          kind: 'connector',
          connectorUuid: 'slack-1',
          actionSlug: 'postMessage',
          config: { channelId: 'C1' }
        }
      },
      meta: { 'personalDailyList.sub-1.slackLabel': '#sales' }
    });

    expect(await readPersonalDailyList(api, 'state-1')).toEqual({
      isEnabled: true,
      hour: 9,
      timeZone: 'Europe/Paris',
      destination: { kind: 'slack', channelId: 'C1', channelLabel: '#sales' }
    });
  });
});

describe('a Slack label the app meta lost', () => {
  it('is read from Slack once and kept again', async () => {
    const { api, meta } = buildFakeApi({
      subscription: {
        ...subscription,
        action: {
          kind: 'connector',
          connectorUuid: 'slack-1',
          actionSlug: 'postMessage',
          config: { channelId: 'C1' }
        }
      },
      connectors: [slackConnector]
    });

    const list = await readPersonalDailyList(api, 'state-1');

    expect(list.destination).toEqual({ kind: 'slack', channelId: 'C1', channelLabel: '#sales' });
    expect(meta['personalDailyList.sub-1.slackLabel']).toBe('#sales');
  });
});

describe('saving the daily list', () => {
  beforeEach(() => {
    vi.stubEnv('APP_BASE_URL', 'https://signals.example.com/');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('subscribes to Cargo email at the hour, with no action', async () => {
    const { api, upserts } = buildFakeApi({});

    await createPersonalDailyListWrites(api).savePersonalDailyList({
      isEnabled: true,
      hour: 8,
      timeZone: 'Europe/Paris',
      destination: { kind: 'email' }
    });

    expect(upserts).toEqual([
      expect.objectContaining({
        stateUuid: 'state-1',
        config: { url: 'https://signals.example.com/api/notification/daily-list' },
        schedule: { type: 'daily', hour: 8 },
        action: null
      })
    ]);
  });

  it('posts in Slack through the Slack connector in use, and keeps the label under a key Cargo takes', async () => {
    const { api, upserts, meta } = buildFakeApi({ connectors: [slackConnector] });

    await createPersonalDailyListWrites(api).savePersonalDailyList({
      isEnabled: true,
      hour: 8,
      timeZone: 'Europe/Paris',
      destination: { kind: 'slack', channelId: 'C1', channelLabel: '#sales' }
    });

    expect(upserts[0]).toEqual(
      expect.objectContaining({
        action: {
          kind: 'connector',
          connectorUuid: 'slack-1',
          actionSlug: 'postMessage',
          config: { channelId: 'C1' }
        }
      })
    );
    const labelKey = Object.keys(meta).find((key) => meta[key] === '#sales');
    expect(labelKey).toMatch(metaKeyPattern);
  });

  it('refuses Slack when the workspace has no Slack connector, and writes nothing', async () => {
    const { api, upserts } = buildFakeApi({});

    await expect(
      createPersonalDailyListWrites(api).savePersonalDailyList({
        isEnabled: true,
        hour: 8,
        timeZone: 'Europe/Paris',
        destination: { kind: 'slack', channelId: 'C1', channelLabel: '#sales' }
      })
    ).rejects.toThrow('Slack is not connected in Cargo yet.');
    expect(upserts).toEqual([]);
  });

  it('asks for the setup first when the workspace has no state yet', async () => {
    const { api } = buildFakeApi({ meta: { project: null } });

    await expect(
      createPersonalDailyListWrites(api).savePersonalDailyList({
        isEnabled: true,
        hour: 8,
        timeZone: 'Europe/Paris',
        destination: { kind: 'email' }
      })
    ).rejects.toThrow('Set up the workspace first, from onboarding.');
  });
});
