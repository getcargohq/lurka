import type { Api } from '@cargo-ai/api';
import { describe, expect, it } from 'vitest';
import { buildPerson } from '../lib/testFixtures';
import type { PostAnalysis } from '../types';
import { createLiveEngine, MODEL_MISSING_MESSAGE } from './liveEngine';

function buildAnalysis(): PostAnalysis {
  return {
    post: {
      postID: '100',
      text: 'We launched',
      createdAt: '2026-11-20T16:00:00.000Z',
      viewCount: 1000,
      replyCount: 1,
      repostCount: 0,
      quoteCount: 0,
      authorHandle: 'launcher',
      authorName: 'Launcher',
      authorImageURL: ''
    },
    counts: { reposts: 0, replies: 1, quotes: 0, engaged: 2, people: 2 },
    breakdown: { couldBuy: 2, creators: 0, engineers: 0, botsAndPromoters: 0, others: 0 },
    previews: [],
    sellsTo: 'a CRM for small agencies',
    judgedAt: '2026-11-21T12:00:00.000Z',
    people: [buildPerson('asker'), buildPerson('builder')],
    creditsUsed: 0
  };
}

/** Cargo's storage, as `model.all` and `record.createBulk` answer: the slice the save uses. */
function buildApi(modelSlugs: string[]) {
  const created: unknown[] = [];
  const api = {
    storage: {
      model: {
        all: async () => ({
          models: modelSlugs.map((slug, index) => ({ uuid: `model-${index}`, slug }))
        })
      },
      record: {
        createBulk: async (payload: unknown) => {
          created.push(payload);
          return {};
        }
      }
    }
  } as unknown as Api;
  return { api, created };
}

describe('createLiveEngine save', () => {
  it('writes every person to the lurka_engagers model, as the app does after a read', async () => {
    const { api, created } = buildApi(['contacts', 'lurka_engagers']);
    await expect(createLiveEngine(api).save(buildAnalysis())).resolves.toEqual({
      outcome: 'saved',
      rowCount: 2
    });
    expect(created).toEqual([
      {
        modelUuid: 'model-1',
        records: [
          { data: expect.objectContaining({ post_id: '100', handle: 'asker', is_buyer: true }) },
          { data: expect.objectContaining({ post_id: '100', handle: 'builder' }) }
        ]
      }
    ]);
  });

  it('saves nothing and says how to set the workspace up when the model is missing', async () => {
    const { api, created } = buildApi(['contacts']);
    await expect(createLiveEngine(api).save(buildAnalysis())).resolves.toEqual({
      outcome: 'skipped',
      message: MODEL_MISSING_MESSAGE
    });
    expect(created).toEqual([]);
  });
});
