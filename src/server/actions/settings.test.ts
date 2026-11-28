import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { applySettingsUpdate, buildCompleteUpdate } from '../../lib/settingsSave';
import type { ResponseCookie, Settings, SettingsUpdate } from '../../types';
import { openCargoSession } from '../data/session';
import { readSettingsAction, saveSettings } from './settings';

type RecordedCall = {
  endpoint: string;
  payload: unknown;
};

const browserCookies = new Map<string, string>();
const setCookies: ResponseCookie[] = [];
const calls: RecordedCall[] = [];
const cargoFailure = { error: null as Error | null };

const refresh = vi.hoisted(() => vi.fn());

vi.mock('next/cache', () => ({
  refresh,
  cacheLife: () => undefined,
  cacheTag: () => undefined,
  revalidateTag: () => undefined
}));

const signedIn = { current: true };

vi.mock('../cargo/auth', () => ({
  getCargoAccessToken: async () => (signedIn.current ? 'user-token' : undefined)
}));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      browserCookies.has(name) ? { name, value: browserCookies.get(name) } : undefined,
    getAll: () => [...browserCookies].map(([name, value]) => ({ name, value })),
    set: (cookie: ResponseCookie) => {
      setCookies.push(cookie);
      browserCookies.set(cookie.name, cookie.value);
    }
  })
}));

vi.mock('@cargo-ai/api', () => ({ buildApi: () => buildLaggingApi() }));

const startingMeta: Record<string, unknown> = {
  alerts: { isEnabled: false, slackChannel: 'sales team' }
};

const cargo = {
  isSlackConnected: false,
  meta: structuredClone(startingMeta)
};

function resetCargo() {
  cargo.isSlackConnected = false;
  cargo.meta = structuredClone(startingMeta);
}

function answerQuery(query: string): Record<string, unknown>[] {
  if (query.includes('AS total_count FROM object.tiltly_organizations'))
    return [{ total_count: 47 }];
  return [];
}

function buildLaggingApi() {
  return {
    oauth: {
      meta: {
        get: async (key: string) => structuredClone(cargo.meta[key]),
        set: async (payload: { key: string; value: unknown }) => {
          if (cargoFailure.error) throw cargoFailure.error;
          calls.push({ endpoint: 'setMeta', payload });
          cargo.meta[payload.key] = structuredClone(payload.value);
        }
      }
    },
    storage: {
      query: { execute: async ({ query }: { query: string }) => ({ rows: answerQuery(query) }) },
      model: { all: async () => ({ models: [] }) }
    },
    userManagement: {
      user: { getCurrent: async () => ({ user: { firstName: 'Camille', lastName: 'Martin' } }) }
    },
    workspaceManagement: {
      workspace: {
        getCurrent: async () => ({ workspace: { name: 'Personal', uuid: 'workspace' } })
      }
    },
    connection: {
      connector: {
        list: async () => ({
          connectors: cargo.isSlackConnected
            ? [{ uuid: 'slack-uuid', integrationSlug: 'slack' }]
            : []
        })
      }
    },
    orchestration: {
      action: {
        execute: async ({ action }: { action: { actionSlug: string } }) => {
          calls.push({ endpoint: action.actionSlug, payload: action });
          return {
            run: { status: 'success', executions: [{ creditsUsedCount: 0 }] },
            runContext: {
              action:
                action.actionSlug === 'listChannels'
                  ? [{ id: 'C0TESTCH02', name: 'cargo-tests', isMember: true, isPrivate: false }]
                  : [{ id: 'U0TESTUS01', name: 'user.one', realName: 'User One' }]
            }
          };
        }
      },
      tool: {
        all: async () => ({
          tools: [{ uuid: 'enrich-uuid', name: 'Enrich company', triggers: [] }]
        })
      }
    }
  };
}

async function readSettingsOnNextPage(): Promise<Settings> {
  const { client } = await openCargoSession();
  return client.getSettings();
}

async function saveLikeTheSettingsPage(shown: Settings, update: SettingsUpdate): Promise<Settings> {
  const result = await saveSettings(
    buildCompleteUpdate(applySettingsUpdate(shown, update), update)
  );
  if (!result.isOk) throw new Error(result.message);
  return result.data;
}

describe('saving settings from the app', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-19T22:30:00.000Z'));
    resetCargo();
    browserCookies.clear();
    setCookies.length = 0;
    calls.length = 0;
    cargoFailure.error = null;
    refresh.mockClear();
    signedIn.current = true;
    browserCookies.set('tiltly-workspace', 'workspace-uuid');
    vi.stubEnv('TILTLY_DEMO', 'false');
    vi.stubEnv('AUTH_SESSION_SECRET', 'cookie-secret');
  });

  it('a saved choice is in the app meta and shows on the next page', async () => {
    const shown = await readSettingsOnNextPage();

    const saved = await saveLikeTheSettingsPage(shown, { alerts: { isEnabled: true } });

    expect(saved.alerts.isEnabled).toBe(true);
    expect(calls.find((call) => call.endpoint === 'setMeta')?.payload).toMatchObject({
      key: 'alerts',
      value: { isEnabled: true, slackChannel: 'sales team' }
    });
    expect((await readSettingsOnNextPage()).alerts.isEnabled).toBe(true);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('sets no recent-changes cookie, since the app meta reads back right away', async () => {
    await saveLikeTheSettingsPage(await readSettingsOnNextPage(), {
      alerts: { isEnabled: true }
    });

    expect(setCookies).toEqual([]);
  });

  it('back-to-back changes keep each other: alerts on, then what you sell, then the zone', async () => {
    await saveSettings({ alerts: { isEnabled: true } });
    await saveSettings({ sellerDescription: 'We help sales teams.' });
    await saveSettings({ alerts: { timeZone: 'Europe/Paris' } });

    const reloaded = await readSettingsOnNextPage();

    expect(reloaded.alerts).toEqual({
      isEnabled: true,
      slackChannel: 'sales team',
      slackChannelLabel: '',
      timeZone: 'Europe/Paris'
    });
    expect(reloaded.sellerDescription).toBe('We help sales teams.');
  });

  it('alerts saved after what you sell keep the description', async () => {
    const shown = await readSettingsOnNextPage();
    const afterDescription = await saveLikeTheSettingsPage(shown, {
      sellerDescription: 'We help sales teams.'
    });
    await saveLikeTheSettingsPage(afterDescription, {
      alerts: { ...afterDescription.alerts, isEnabled: true }
    });

    expect((await readSettingsOnNextPage()).sellerDescription).toBe('We help sales teams.');
  });

  it('turns down a time zone Node does not know without writing to Cargo', async () => {
    const result = await saveSettings({ alerts: { timeZone: 'Mars/Olympus' } });

    expect(result).toEqual({ isOk: false, message: 'Choose a time zone like Europe/Paris.' });
    expect(calls).toEqual([]);
    expect(setCookies).toEqual([]);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('saves the picked Slack channel without asking Slack again', async () => {
    cargo.isSlackConnected = true;
    const shown = await readSettingsOnNextPage();

    const saved = await saveLikeTheSettingsPage(shown, {
      alerts: { isEnabled: true, slackChannel: 'C0CARGOTESTS', slackChannelLabel: '#cargo-tests' }
    });
    calls.length = 0;
    await saveLikeTheSettingsPage(saved, { alerts: { timeZone: 'Europe/Paris' } });

    expect(saved.alerts.slackChannel).toBe('C0CARGOTESTS');
    expect(saved.alerts.slackChannelLabel).toBe('#cargo-tests');
    expect(calls.map((call) => call.endpoint)).toEqual(['setMeta']);
  });

  it('a failed write tells the rep and leaves the page as it was', async () => {
    const shown = await readSettingsOnNextPage();
    cargoFailure.error = new Error('Cargo is unavailable.');

    const update = { alerts: { isEnabled: true } };
    const result = await saveSettings(
      buildCompleteUpdate(applySettingsUpdate(shown, update), update)
    );

    expect(result).toEqual({ isOk: false, message: 'Cargo is unavailable.' });
    expect(setCookies).toEqual([]);
    expect(refresh).not.toHaveBeenCalled();
    cargoFailure.error = null;
    expect((await readSettingsOnNextPage()).alerts.isEnabled).toBe(false);
  });
});

describe('settings with Cargo sign-in', () => {
  beforeEach(() => {
    resetCargo();
    browserCookies.clear();
    setCookies.length = 0;
    calls.length = 0;
    cargoFailure.error = null;
    signedIn.current = true;
    browserCookies.set('tiltly-workspace', 'workspace-uuid');
    vi.stubEnv('TILTLY_DEMO', 'false');
    vi.stubEnv('AUTH_SESSION_SECRET', 'cookie-secret');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('asks a visitor with no session to sign in, without reading Cargo', async () => {
    signedIn.current = false;

    expect(await readSettingsAction()).toEqual({ isOk: false, message: 'Sign in to continue.' });
    expect(await saveSettings({ alerts: { isEnabled: true } })).toEqual({
      isOk: false,
      message: 'Sign in to continue.'
    });
    expect(calls).toEqual([]);
  });

  it('asks a signed-in person with no workspace to pick one, without reading Cargo', async () => {
    browserCookies.delete('tiltly-workspace');

    expect(await readSettingsAction()).toEqual({
      isOk: false,
      message: 'Pick a workspace to continue.'
    });
    expect(calls).toEqual([]);
  });

  it('lets anyone signed in change settings, and offers sign-out', async () => {
    const result = await readSettingsAction();
    if (result.isOk === false) throw new Error(result.message);
    const shown = result.data;

    const saved = await saveLikeTheSettingsPage(shown, { sellerDescription: 'We help clinics.' });

    expect(shown.canSignOut).toBe(true);
    expect(saved.sellerDescription).toBe('We help clinics.');
  });
});
