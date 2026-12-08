import type { Api } from '@cargo-ai/api';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ACTION_CONFIG } from '../../lib/lurkaConfig';
import { getAt } from '../../lib/testFixtures';
import { createCargoActionRunner } from './cargoActionRunner';

const FINISHED = {
  run: { status: 'success', errorMessage: null, executions: [{ creditsUsedCount: 0.02 }] },
  runContext: { action: { ok: true } }
};

function buildApi(answers: (() => Promise<unknown>)[]) {
  const calls = { count: 0 };
  const api = {
    connection: {
      connector: {
        list: async () => ({ connectors: [{ uuid: 'connector-1', integrationSlug: 'x' }] }),
        autocomplete: async (payload: { connectorUuid: string; slug: string }) => ({
          results: [{ value: `${payload.connectorUuid}/${payload.slug}`, label: '@lurka' }]
        })
      }
    },
    orchestration: {
      action: {
        execute: () => {
          const answer = getAt(answers, Math.min(calls.count, answers.length - 1));
          calls.count += 1;
          return answer();
        }
      }
    }
  } as unknown as Api;
  return { api, calls };
}

const never = () => new Promise<unknown>(() => undefined);

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('the Cargo action runner', () => {
  it('tries a hung X call once more and returns its answer', async () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { api, calls } = buildApi([never, async () => FINISHED]);
    const answer = createCargoActionRunner(api).runConnector('x', 'getPostDetails', {});

    await vi.advanceTimersByTimeAsync(ACTION_CONFIG.connectorTimeoutMilliseconds + 1);

    expect(await answer).toEqual({ ok: true });
    expect(calls.count).toBe(2);
  });

  it('fails a call that hangs twice instead of waiting forever', async () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { api } = buildApi([never]);
    const answer = createCargoActionRunner(api).runConnector('x', 'getPostDetails', {});
    const outcome = answer.then(
      () => 'answered',
      (error: unknown) => (error instanceof Error ? error.message : String(error))
    );

    await vi.advanceTimersByTimeAsync(2 * ACTION_CONFIG.connectorTimeoutMilliseconds + 1);

    expect(await outcome).toBe('x.getPostDetails gave no answer in 120 s.');
  });

  it('never tries a hung write again, since the first try may have posted', async () => {
    vi.useFakeTimers();
    const { api, calls } = buildApi([never, async () => FINISHED]);
    const answer = createCargoActionRunner(api).runConnectorOnce('x', 'createPost', {});
    const outcome = answer.then(
      () => 'answered',
      (error: unknown) => (error instanceof Error ? error.message : String(error))
    );

    await vi.advanceTimersByTimeAsync(2 * ACTION_CONFIG.connectorTimeoutMilliseconds + 1);

    expect(await outcome).toBe('x.createPost gave no answer in 120 s.');
    expect(calls.count).toBe(1);
  });

  it('lists an autocomplete of the workspace’s own connector', async () => {
    const { api } = buildApi([async () => FINISHED]);

    expect(await createCargoActionRunner(api).runAutocomplete('x', 'listAccounts')).toEqual([
      { value: 'connector-1/listAccounts', label: '@lurka' }
    ]);
  });

  it('fails an autocomplete when the workspace has no connector for it', async () => {
    const { api } = buildApi([async () => FINISHED]);

    await expect(
      createCargoActionRunner(api).runAutocomplete('hubspot', 'listObjectTypes')
    ).rejects.toThrow('This workspace has no hubspot connector to look listObjectTypes up in.');
  });
});
