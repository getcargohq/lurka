import { checkIsBuyer, checkIsPromoterCandidate } from '../../lib/buyerRule';
import { extractCompany, getTitle } from '../../lib/company';
import { createLimiter, mapWithConcurrency } from '../../lib/concurrency';
import { removeHouseAccounts } from '../../lib/houseAccounts';
import { describePost } from '../../lib/jev';
import { JUDGE_CONFIG, PROMOTER_CONFIG } from '../../lib/lurkaConfig';
import { getHandlePlatform } from '../../lib/platform';
import { NOT_CHECKED } from '../../lib/promoter';
import { addFeedItem, describeFeedItem } from '../../lib/reading';
import { buildPostCard, buildSummary, rankBuyers } from '../../lib/summary';
import type {
  Engager,
  JudgedPerson,
  Judgement,
  PostAnalysis,
  PromoterCheck,
  ReadProgress,
  SourcePost
} from '../../types';
import { checkPromoter } from './checkPromoter';
import { fetchEngagement } from './fetchEngagement';
import { inferSellsTo } from './inferSellsTo';
import { judgePerson } from './judge';
import { paraphraseBuyers } from './paraphrase';
import type { ActionRunner, AnalyzeOptions, PipelineDependencies } from './pipeline.types';

/**
 * The whole read of one post: who engaged, Jev's judgement of each of them (ten at once), the
 * paid promoter check on likely buyers alongside (six at once, so sorting never waits on it),
 * and for a public answer the paraphrases of what the top buyers said.
 */
export async function analyzePost(
  dependencies: PipelineDependencies,
  postID: string,
  options: AnalyzeOptions
): Promise<PostAnalysis> {
  const { runner, getNow } = dependencies;
  const progress: ReadProgress = {
    stage: 'collecting',
    peopleCount: 0,
    sortedCount: 0,
    candidateCount: 0,
    checkedCount: 0,
    buyerCount: 0,
    setAsideCount: 0,
    feed: []
  };
  const report = () => {
    if (options.onProgress !== undefined) options.onProgress({ ...progress });
  };
  report();
  const sortUntil = getNow().getTime() + options.sortMilliseconds;
  // The post shows as soon as it is read: the lists after it take up to a minute.
  const engagement = await fetchEngagement(dependencies, postID, options.sortCap, (read) => {
    if (options.onPost !== undefined) options.onPost(buildPostCard(read));
    report();
  });
  const { post } = engagement;
  progress.stage = 'sorting';
  const everyone = removeHouseAccounts(engagement.people, post.author);
  const crowd = everyone.slice(0, options.sortCap);
  progress.peopleCount = crowd.length;
  report();
  const sellsTo = await getSellsTo(runner, post, options.sellsTo);
  const postDescription = describePost(post);
  const limitPromoterChecks = createLimiter(PROMOTER_CONFIG.concurrency);

  const settle = (engager: Engager, judgement: Judgement, promoter: PromoterCheck) => {
    const person = toJudgedPerson(engager, judgement, promoter);
    if (person.isBuyer === true) progress.buyerCount += 1;
    if (promoter.isSetAside === true || judgement.role === 'bot') progress.setAsideCount += 1;
    progress.feed = addFeedItem(progress.feed, describeFeedItem(person));
    report();
    return person;
  };

  const pending = await mapWithConcurrency(
    crowd,
    JUDGE_CONFIG.concurrency,
    async (engager): Promise<Promise<JudgedPerson> | null> => {
      if (getNow().getTime() >= sortUntil) return null;
      const judgement = await judgePerson(dependencies, engager, sellsTo, postDescription);
      progress.sortedCount += 1;
      // Paid launch boosting is an X habit, and LinkedIn's recent posts cost about a credit a
      // person (20 items at 0.05, no limit), so LinkedIn people are not checked.
      if (
        options.shouldCheckPromoters === false ||
        getHandlePlatform(engager.user.handle) === 'linkedin' ||
        checkIsPromoterCandidate(judgement) === false
      ) {
        return Promise.resolve(settle(engager, judgement, NOT_CHECKED));
      }
      progress.candidateCount += 1;
      report();
      return limitPromoterChecks(() =>
        checkPromoter(dependencies, engager.user, post.createdAt)
      ).then((promoter) => {
        progress.checkedCount += 1;
        return settle(engager, judgement, promoter);
      });
    }
  );
  progress.stage = 'checking';
  report();
  const people = await Promise.all(
    pending.filter((person): person is Promise<JudgedPerson> => person !== null)
  );
  progress.stage = 'answer';
  report();
  const paraphrases = await getParaphrases(runner, people, options.shouldParaphrase);
  const summary = buildSummary({
    post,
    repostCount: engagement.repostCount,
    replyCount: engagement.replyCount,
    quoteCount: engagement.quoteCount,
    people,
    engagedCount: everyone.length + engagement.unreadCount,
    paraphrases,
    sellsTo,
    judgedAt: getNow()
  });
  return { ...summary, people, creditsUsed: runner.getCreditsUsed() };
}

function toJudgedPerson(
  engager: Engager,
  judgement: Judgement,
  promoter: PromoterCheck
): JudgedPerson {
  const { user } = engager;
  return {
    handle: user.handle,
    name: user.name,
    bio: user.bio,
    title: getTitle(user.bio),
    company: extractCompany(user.bio, user.website),
    website: user.website,
    profileImageURL: user.profileImageURL,
    followersCount: user.followersCount,
    engagements: engager.engagements,
    judgement,
    promoter,
    isBuyer: checkIsBuyer(judgement, promoter),
    email: '',
    emailStatus: 'notLooked',
    phone: '',
    phoneStatus: 'notLooked'
  };
}

/** Who buyers are sorted for: what the reader said, or else inferred from the author. */
async function getSellsTo(
  runner: ActionRunner,
  post: SourcePost,
  sellsTo: string | null
): Promise<string> {
  if (sellsTo !== null && sellsTo.trim() !== '') return sellsTo.trim();
  return inferSellsTo(runner, post);
}

/** Paraphrases for the public page's blurred rows; a signed-in read shows the words instead. */
async function getParaphrases(
  runner: ActionRunner,
  people: JudgedPerson[],
  shouldParaphrase: boolean
): Promise<string[]> {
  if (shouldParaphrase === false) return [];
  return paraphraseBuyers(runner, rankBuyers(people));
}
