import { isBuyer, isBuyerCandidate } from '../../lib/buyerRule';
import { createLimiter, mapWithConcurrency } from '../../lib/concurrency';
import { buildJudgeQuestions, buildJudgeState, describePost, readJudgement } from '../../lib/jev';
import { notSetAside, promoterConfig } from '../../lib/promoterConfig';
import { buildSummary } from '../../lib/summary';
import { readWork } from '../../lib/work';
import type { Engager, JudgedPerson, Judgement, PostAnalysis, ReadProgress } from '../../types';
import { enrichBuyers } from './enrich';
import { inferSellsTo } from './inferSellsTo';
import type { AnalyzeOptions, PipelineDependencies } from './pipeline.types';
import { isPromoter } from './promoter';
import { readEngagement } from './readEngagement';

/** About ten Jev calls at once. */
export const jevConcurrency = 10;

const unjudged: Judgement = {
  role: 'unrelated',
  roleConfidence: 0,
  buyerScore: 0,
  genuineInterest: 0
};

async function judge(
  dependencies: PipelineDependencies,
  engager: Engager,
  sellsTo: string,
  postDescription: string
): Promise<Judgement> {
  try {
    return readJudgement(
      await dependencies.runner.runConnector('typesafe', 'evaluate', {
        state: buildJudgeState(engager, postDescription),
        questions: buildJudgeQuestions(sellsTo)
      })
    );
  } catch (error) {
    // One failed judgement leaves that person out of the buyers, not the whole post.
    console.error(error instanceof Error ? error.message : String(error));
    return unjudged;
  }
}

async function checkPromoter(
  dependencies: PipelineDependencies,
  engager: Engager,
  judgement: Judgement,
  limitPromoterChecks: ReturnType<typeof createLimiter>
) {
  if (promoterConfig.checksOnlyCandidates === true && isBuyerCandidate(judgement) === false) {
    return notSetAside;
  }
  try {
    return await limitPromoterChecks(() =>
      isPromoter(
        {
          handle: engager.user.handle,
          bio: engager.user.bio,
          followersCount: engager.user.followersCount
        },
        dependencies
      )
    );
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return notSetAside;
  }
}

function toJudgedPerson(engager: Engager, judgement: Judgement, promoter = notSetAside) {
  const { user } = engager;
  const work = readWork(user.bio, user.website);
  return {
    handle: user.handle,
    name: user.name,
    bio: user.bio,
    title: work.title,
    company: work.company,
    website: user.website,
    profileImageURL: user.profileImageURL,
    followersCount: user.followersCount,
    engagements: engager.engagements,
    texts: engager.texts,
    judgement,
    promoter,
    isBuyer: isBuyer(judgement, promoter),
    email: null
  } satisfies JudgedPerson;
}

/**
 * The whole pipeline for one post: read who engaged, judge each person with Jev, set aside
 * launch promoters among the candidates, and, signed in, find buyers' work emails.
 */
export async function analyzePost(
  dependencies: PipelineDependencies,
  postID: string,
  options: AnalyzeOptions
): Promise<PostAnalysis> {
  const report = (progress: ReadProgress) => {
    if (options.onProgress !== undefined) options.onProgress(progress);
  };
  report({ stage: 'post', peopleCount: 0, judgedCount: 0 });
  const engagement = await readEngagement(dependencies, postID);
  const peopleCount = engagement.people.length;
  report({ stage: 'people', peopleCount, judgedCount: 0 });
  const sellsTo =
    options.sellsTo !== null && options.sellsTo.trim() !== ''
      ? options.sellsTo.trim()
      : await inferSellsTo(dependencies.runner, engagement.post);
  const postDescription = describePost(engagement.post.author.handle, engagement.post.text);
  const limitPromoterChecks = createLimiter(promoterConfig.parallelChecks);
  let judgedCount = 0;
  const people = await mapWithConcurrency(
    engagement.people,
    jevConcurrency,
    async (engager): Promise<JudgedPerson> => {
      const judgement = await judge(dependencies, engager, sellsTo, postDescription);
      const promoter = await checkPromoter(
        dependencies,
        engager,
        judgement,
        limitPromoterChecks
      );
      judgedCount += 1;
      report({ stage: 'judging', peopleCount, judgedCount });
      return toJudgedPerson(engager, judgement, promoter);
    }
  );
  if (options.shouldEnrich === true) report({ stage: 'emails', peopleCount, judgedCount });
  const enriched =
    options.shouldEnrich === true ? await enrichBuyers(dependencies.runner, people) : people;
  const summary = buildSummary({
    post: engagement.post,
    repostCount: engagement.reposters.length,
    replyCount: engagement.replies.length,
    quoteCount: engagement.quotes.length,
    people: enriched,
    sellsTo,
    judgedAt: options.getNow()
  });
  return { ...summary, people: enriched };
}
