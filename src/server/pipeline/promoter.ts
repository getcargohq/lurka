import {
  buildPromoterQuestions,
  promoterConfig,
  readPromoterVerdict
} from '../../lib/promoterConfig';
import { readRecords, readWrittenPost } from '../../lib/xParsing';
import type { PromoterCheck } from '../../types';
import type { ActionRunner, PipelineDependencies } from './pipeline.types';

type PromoterCandidate = {
  handle: string;
  bio: string;
  followersCount: number;
};

export const unreadPostsMessage = 'X did not return this account’s recent posts.';

function hasFallbackError(output: unknown): boolean {
  return (
    typeof output === 'object' &&
    output !== null &&
    Array.isArray(output) === false &&
    'fallbackErrorMessage' in output
  );
}

/**
 * `getUserPosts` sometimes answers `{ fallbackErrorMessage }` instead of posts when X's rate
 * limit is hit: those are retried, waiting longer each time.
 */
async function readRecentPosts(
  runner: ActionRunner,
  waitForX: () => Promise<void>,
  handle: string,
  sleep: (milliseconds: number) => Promise<void>
): Promise<unknown[]> {
  for (let attempt = 0; attempt <= promoterConfig.retryCount; attempt += 1) {
    if (attempt > 0) await sleep(promoterConfig.retryDelayMilliseconds * 2 ** (attempt - 1));
    await waitForX();
    const output = await runner.runConnector('x', 'getUserPosts', {
      handle,
      limit: promoterConfig.postLimit
    });
    if (hasFallbackError(output) === false) return readRecords(output);
  }
  throw new Error(unreadPostsMessage);
}

const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

/**
 * Whether someone is a launch promoter, from their 20 most recent posts and two Jev
 * questions. Every knob is in `promoterConfig`.
 */
export async function isPromoter(
  person: PromoterCandidate,
  { runner, waitForX }: PipelineDependencies,
  sleep: (milliseconds: number) => Promise<void> = wait
): Promise<PromoterCheck> {
  const posts = (await readRecentPosts(runner, waitForX, person.handle, sleep)).map(
    readWrittenPost
  );
  const output = await runner.runConnector('typesafe', 'evaluate', {
    state: {
      handle: person.handle,
      bio: person.bio,
      followers_count: person.followersCount,
      recent_posts: posts
        .filter((post) => post.text !== '')
        .map((post) => ({ date: post.createdAt, text: post.text }))
    },
    questions: buildPromoterQuestions()
  });
  return readPromoterVerdict(output, person.followersCount);
}
