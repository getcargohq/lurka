import type { Api } from '@cargo-ai/api';
import { describe, expect, it } from 'vitest';
import { workspaceConfig } from '../../lib/lurkaConfig';
import {
  checkIsWarehouseMissing,
  WarehouseNotReadyError,
  waitForWarehouse
} from './waitForWarehouse';

const warehouseMissing = { type: 'RequestError', status: 404, reason: 'clientNotFound' };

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

describe('waiting for the warehouse', () => {
  it('answers after one query when the warehouse is there', async () => {
    const { api, calls } = buildApi([]);
    const { clock, options } = buildClock();

    await waitForWarehouse(api, 'workspace-ready', options);

    expect(calls).toEqual(['select 1']);
    expect(clock.waits).toEqual([]);
  });

  it('checks again every few seconds while Cargo says it has no warehouse yet', async () => {
    const { api, calls } = buildApi([warehouseMissing, warehouseMissing, warehouseMissing]);
    const { clock, options } = buildClock();

    await waitForWarehouse(api, 'workspace-later', options);

    expect(calls).toHaveLength(4);
    expect(clock.waits).toEqual([3000, 3000, 3000]);
  });

  it('remembers a ready warehouse, so the next call queries nothing', async () => {
    const { api, calls } = buildApi([]);
    const { options } = buildClock();

    await waitForWarehouse(api, 'workspace-remembered', options);
    await waitForWarehouse(api, 'workspace-remembered', options);

    expect(calls).toHaveLength(1);
  });

  it('asks to try again in a minute once it has waited long enough', async () => {
    const { api } = buildApi(Array.from({ length: 100 }, () => warehouseMissing));
    const { clock, options } = buildClock();

    await expect(waitForWarehouse(api, 'workspace-never', options)).rejects.toThrow(
      WarehouseNotReadyError
    );
    expect(clock.now).toBeLessThanOrEqual(workspaceConfig.warehouseWaitMilliseconds);
  });

  it('rethrows any other refusal at once', async () => {
    const refused = { type: 'AuthorizationError', status: 403, reason: 'forbidden' };
    const { api, calls } = buildApi([refused]);
    const { options } = buildClock();

    await expect(waitForWarehouse(api, 'workspace-refused', options)).rejects.toBe(refused);
    expect(calls).toHaveLength(1);
  });

  it('tells a missing warehouse by its reason, not its message', () => {
    expect(checkIsWarehouseMissing(warehouseMissing)).toBe(true);
    expect(checkIsWarehouseMissing({ type: 'RequestError', reason: 'modelNotFound' })).toBe(false);
    expect(checkIsWarehouseMissing(new Error('System of record client not found.'))).toBe(false);
  });
});
