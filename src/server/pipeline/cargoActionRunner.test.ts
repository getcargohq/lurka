import type { Api } from '@cargo-ai/api';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { actionConfig } from '../../lib/lurkaConfig';
import { createCargoActionRunner } from './cargoActionRunner';

vi.mock('server-only', () => ({}));

const finished = {
  run: { status: 'success', errorMessage: null, executions: [{ creditsUsedCount: 0.02 }] },
  runContext: { action: { ok: true } }
};

function buildApi(answers: (() => Promise<unknown>)[]) {
  const calls = { count: 0 };
  const api = {
    connection: {
      connector: {
        list: async () => ({ connectors: [{ uuid: 'connector-1', integrationSlug: 'x' }] })
      }
    },
    orchestration: {
      action: {
        execute: () => {
          const answer = answers[Math.min(calls.count, answers.length - 1)];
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
    const { api, calls } = buildApi([never, async () => finished]);
    const answer = createCargoActionRunner(api).runConnector('x', 'getPostDetails', {});

    await vi.advanceTimersByTimeAsync(actionConfig.connectorTimeoutMilliseconds + 1);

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

    await vi.advanceTimersByTimeAsync(2 * actionConfig.connectorTimeoutMilliseconds + 1);

    expect(await outcome).toBe('x.getPostDetails gave no answer in 120 s.');
  });
});
