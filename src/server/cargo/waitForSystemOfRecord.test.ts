import type { Api } from '@cargo-ai/api';
import { describe, expect, it } from 'vitest';
import { WORKSPACE_CONFIG } from '../../lib/lurkaConfig';
import { SystemOfRecordNotReadyError, waitForSystemOfRecord } from './waitForSystemOfRecord';

const SYSTEM_OF_RECORD_MISSING = { type: 'RequestError', status: 404, reason: 'clientNotFound' };

function buildApi(answers: unknown[]) {
  const calls: string[] = [];
  const api = {
    storage: {
      query: {
        execute: async ({ query }: { query: string }) => {
          calls.push(query);
          const answer = answers.shift();
          if (answer !== undefined) throw answer;
          return { rows: [{ '?column?': 1 }], isRefreshing: false };
        }
      }
    }
  } as unknown as Api;
  return { api, calls };
}

function buildClock() {
  const clock = { now: 0, waits: [] as number[] };
  return {
    clock,
    options: {
      now: () => clock.now,
      sleep: async (milliseconds: number) => {
        clock.waits.push(milliseconds);
        clock.now += milliseconds;
      }
    }
  };
}

describe('waiting for the system of record', () => {
  it('answers after one query when the system of record is there', async () => {
    const { api, calls } = buildApi([]);
    const { clock, options } = buildClock();

    await waitForSystemOfRecord(api, 'workspace-ready', options);

    expect(calls).toEqual(['select 1']);
    expect(clock.waits).toEqual([]);
  });

  it('checks again every few seconds while Cargo says it has no system of record yet', async () => {
    const { api, calls } = buildApi([
      SYSTEM_OF_RECORD_MISSING,
      SYSTEM_OF_RECORD_MISSING,
      SYSTEM_OF_RECORD_MISSING
    ]);
    const { clock, options } = buildClock();

    await waitForSystemOfRecord(api, 'workspace-later', options);

    expect(calls).toHaveLength(4);
    expect(clock.waits).toEqual([3000, 3000, 3000]);
  });

  it('remembers a ready system of record, so the next call queries nothing', async () => {
    const { api, calls } = buildApi([]);
    const { options } = buildClock();

    await waitForSystemOfRecord(api, 'workspace-remembered', options);
    await waitForSystemOfRecord(api, 'workspace-remembered', options);

    expect(calls).toHaveLength(1);
  });

  it('asks to try again in a minute once it has waited long enough', async () => {
    const { api } = buildApi(Array.from({ length: 100 }, () => SYSTEM_OF_RECORD_MISSING));
    const { clock, options } = buildClock();

    await expect(waitForSystemOfRecord(api, 'workspace-never', options)).rejects.toThrow(
      SystemOfRecordNotReadyError
    );
    expect(clock.now).toBeLessThanOrEqual(WORKSPACE_CONFIG.systemOfRecordWaitMilliseconds);
  });

  it('rethrows any other refusal at once', async () => {
    const refused = { type: 'AuthorizationError', status: 403, reason: 'forbidden' };
    const { api, calls } = buildApi([refused]);
    const { options } = buildClock();

    await expect(waitForSystemOfRecord(api, 'workspace-refused', options)).rejects.toBe(refused);
    expect(calls).toHaveLength(1);
  });

  it.each([
    ['another missing thing', { type: 'RequestError', status: 404, reason: 'modelNotFound' }],
    ['the words alone', new Error('System of record client not found.')]
  ])('tells a missing system of record by its reason, so it rethrows %s', async (_, refused) => {
    const { api, calls } = buildApi([refused]);
    const { options } = buildClock();

    await expect(waitForSystemOfRecord(api, 'workspace-other-refusal', options)).rejects.toBe(
      refused
    );
    expect(calls).toHaveLength(1);
  });
});
