import type { Api } from '@cargo-ai/api';
import { describe, expect, it } from 'vitest';
import { loadModelUuid } from './modelUuids';

function buildCountingApi(models: { slug: string; uuid: string }[]) {
  const counter = { listCount: 0 };
  const api = {
    storage: {
      model: {
        all: async () => {
          counter.listCount += 1;
          return { models };
        }
      }
    }
  } as unknown as Api;
  return { api, counter };
}

const startedAt = Date.parse('2026-11-20T07:00:00.000Z');

describe('loadModelUuid', () => {
  it('lists the models once and reuses them for later writes', async () => {
    const { api, counter } = buildCountingApi([
      { slug: 'tiltly_organizations', uuid: 'organizations-uuid' },
      { slug: 'tiltly_feedback', uuid: 'feedback-uuid' }
    ]);

    expect(await loadModelUuid(api, 'tiltly_organizations', startedAt)).toBe('organizations-uuid');
    expect(await loadModelUuid(api, 'tiltly_feedback', startedAt + 60_000)).toBe('feedback-uuid');
    expect(counter.listCount).toBe(1);
  });

  it('lists the models again after ten minutes', async () => {
    const { api, counter } = buildCountingApi([
      { slug: 'tiltly_organizations', uuid: 'organizations-uuid' }
    ]);

    await loadModelUuid(api, 'tiltly_organizations', startedAt);
    await loadModelUuid(api, 'tiltly_organizations', startedAt + 10 * 60 * 1000 + 1);

    expect(counter.listCount).toBe(2);
  });

  it('names a missing model and looks again on the next write, in case it was just deployed', async () => {
    const { api, counter } = buildCountingApi([
      { slug: 'tiltly_organizations', uuid: 'organizations-uuid' }
    ]);

    await expect(loadModelUuid(api, 'tiltly_feedback', startedAt)).rejects.toThrow(
      'The Cargo model tiltly_feedback is missing. Deploy the Cargo project.'
    );
    await loadModelUuid(api, 'tiltly_organizations', startedAt + 1000);

    expect(counter.listCount).toBe(2);
  });

  it("never hands one workspace's model ids to another", async () => {
    const first = buildCountingApi([{ slug: 'tiltly_organizations', uuid: 'first-uuid' }]);
    const second = buildCountingApi([{ slug: 'tiltly_organizations', uuid: 'second-uuid' }]);

    expect(await loadModelUuid(first.api, 'tiltly_organizations', startedAt)).toBe('first-uuid');
    expect(await loadModelUuid(second.api, 'tiltly_organizations', startedAt)).toBe('second-uuid');
  });
});
