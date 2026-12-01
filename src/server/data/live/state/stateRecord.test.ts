import type { Api } from '@cargo-ai/api';
import { describe, expect, it } from 'vitest';
import { ensureState, getStateRecord } from './stateRecord';

const WORKSPACE_UUID = 'workspace-1';

function buildState(uuid: string, overrides: Record<string, unknown> = {}) {
  return {
    uuid,
    workspaceUuid: WORKSPACE_UUID,
    contents: { resources: { 'model:lurka_engagers': {} } },
    updatedAt: '2026-11-01T00:00:00.000Z',
    ...overrides
  };
}

function buildFakeApi(stored: Record<string, unknown>, states: ReturnType<typeof buildState>[]) {
  const writes: { key: string; value: unknown }[] = [];
  const created: unknown[] = [];
  const api = {
    workspaceManagement: {
      meta: {
        get: async (key: string) =>
          key in stored ? { value: stored[key], version: 1 } : undefined,
        set: async (payload: { key: string; value: unknown }) => {
          writes.push(payload);
          return { outcome: 'set', version: 1 };
        }
      },
      state: {
        all: async () => ({ states }),
        create: async (payload: unknown) => {
          created.push(payload);
          return { state: { uuid: 'new-state' } };
        }
      }
    }
  } as unknown as Api;
  return { api, writes, created };
}

describe('finding the state a CLI deploy made', () => {
  it('takes the latest Lurka state of this workspace', async () => {
    const states = [
      buildState('older'),
      buildState('latest', { updatedAt: '2026-11-20T00:00:00.000Z' }),
      buildState('other-workspace', {
        workspaceUuid: 'workspace-2',
        updatedAt: '2026-11-22T00:00:00.000Z'
      }),
      buildState('other-project', {
        contents: { resources: { 'model:accounts': {} } },
        updatedAt: '2026-11-22T00:00:00.000Z'
      })
    ];

    const { api } = buildFakeApi({}, states);

    expect(await ensureState(api, WORKSPACE_UUID)).toEqual({ stateUuid: 'latest', version: '' });
  });

  it('finds none in a workspace Lurka never deployed to, and creates one', async () => {
    const { api, created } = buildFakeApi({}, [buildState('empty', { contents: {} })]);

    expect(await ensureState(api, WORKSPACE_UUID)).toEqual({ stateUuid: 'new-state', version: '' });
    expect(created).toHaveLength(1);
  });
});

describe('the state this workspace deploys into', () => {
  it('keeps the one in the meta', async () => {
    const { api, writes, created } = buildFakeApi(
      { project: { stateUuid: 'kept', version: 'v1' } },
      [buildState('existing')]
    );

    expect(await ensureState(api, WORKSPACE_UUID)).toEqual({
      stateUuid: 'kept',
      version: 'v1'
    });
    expect(writes).toEqual([]);
    expect(created).toEqual([]);
  });

  it('adopts the state a CLI deploy made, and records it before deploying', async () => {
    const { api, writes, created } = buildFakeApi({}, [buildState('existing')]);

    expect(await ensureState(api, WORKSPACE_UUID)).toEqual({
      stateUuid: 'existing',
      version: ''
    });
    expect(writes).toEqual([{ key: 'project', value: { stateUuid: 'existing', version: '' } }]);
    expect(created).toEqual([]);
  });

  it('creates one in a workspace with none', async () => {
    const { api, writes } = buildFakeApi({}, []);

    expect(await ensureState(api, WORKSPACE_UUID)).toEqual({
      stateUuid: 'new-state',
      version: ''
    });
    expect(writes).toEqual([{ key: 'project', value: { stateUuid: 'new-state', version: '' } }]);
  });

  it('reads nothing usable from an empty or broken record', async () => {
    expect(await getStateRecord(buildFakeApi({}, []).api)).toBeNull();
    expect(await getStateRecord(buildFakeApi({ project: { version: 'v1' } }, []).api)).toBeNull();
  });
});
