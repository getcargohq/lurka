import type { Api } from '@cargo-ai/api';
import { removeHouseAccounts } from '../lib/houseAccounts';
import { buildPostCard } from '../lib/summary';
import { ENGAGER_MODEL_SLUG } from '../server/data/live/engagerColumns';
import { writeEngagers } from '../server/data/live/engagerRecords';
import { fetchEngagement } from '../server/pipeline/fetchEngagement';
import {
  buildPipelineDependencies,
  runEmailLookups,
  runPipeline
} from '../server/pipeline/runInWorkspace';
import type { CheckEngine, PostAnalysis, SaveResult } from '../types';

export const MODEL_MISSING_MESSAGE =
  'Not saved: this workspace has no Lurka people list yet. Sign in at https://lurka.ai/app once to set it up, then check again.';

/** The same pipeline the app runs, in the workspace behind `api`, on its credits. */
export function createLiveEngine(api: Api): CheckEngine {
  return {
    kind: 'live',
    preview: async (postID, sortCap) => {
      const engagement = await fetchEngagement(
        buildPipelineDependencies(api),
        postID,
        sortCap,
        () => {}
      );
      const engagedCount =
        removeHouseAccounts(engagement.people, engagement.post.author).length +
        engagement.unreadCount;
      return {
        post: buildPostCard(engagement.post),
        engagedCount,
        sortedCount: Math.min(engagedCount, sortCap)
      };
    },
    check: (postID, options) =>
      runPipeline(api, postID, {
        sellsTo: options.sellsTo,
        shouldParaphrase: false,
        sortCap: options.sortCap,
        sortMilliseconds: options.sortMilliseconds,
        shouldCheckPromoters: options.shouldCheckPromoters,
        onProgress: options.onProgress
      }),
    save: (analysis) => saveEngagers(api, analysis),
    findEmails: (people, onAnswer) => runEmailLookups(api, people, onAnswer),
    getNow: () => Date.now()
  };
}

/**
 * Writes the read's people to the workspace's `lurka_engagers` model, as the signed-in app
 * does after a read. The model is deployed by the app's onboarding: a deploy needs the project
 * files and the app's own storage, which a command line token cannot reach.
 */
async function saveEngagers(api: Api, analysis: PostAnalysis): Promise<SaveResult> {
  const { models } = await api.storage.model.all();
  if (models.some((model) => model.slug === ENGAGER_MODEL_SLUG) === false) {
    return { outcome: 'skipped', message: MODEL_MISSING_MESSAGE };
  }
  await writeEngagers(api, analysis, 'cli');
  return { outcome: 'saved', rowCount: analysis.people.length };
}
