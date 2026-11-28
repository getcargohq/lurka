import type {
  Breakdown,
  BuyerPreview,
  JudgedPerson,
  PostAnalysis,
  PostCard,
  PostSummary,
  XPost
} from '../types';
import { compareInOrder } from './compare';
import { describeWithoutWords, getPreviewEngagement, getPublicRole } from './paraphrase';
import { publicConfig } from './realreachConfig';

export function buildPostCard(post: XPost): PostCard {
  return {
    postID: post.postID,
    text: post.text,
    createdAt: post.createdAt,
    viewCount: post.viewCount,
    replyCount: post.replyCount,
    repostCount: post.repostCount,
    quoteCount: post.quoteCount,
    authorHandle: post.author.handle,
    authorName: post.author.name,
    authorImageURL: post.author.profileImageURL
  };
}

/**
 * Everyone in the groups the public answer names, adding up to everyone: buyers, then bots
 * and accounts set aside as promoters, then creators and engineers, then the rest.
 */
export function countBreakdown(people: JudgedPerson[]): Breakdown {
  const rest = people.filter((person) => person.isBuyer === false);
  const isSetAside = (person: JudgedPerson) =>
    person.judgement.role === 'bot' || person.promoter.isSetAside === true;
  const kept = rest.filter((person) => isSetAside(person) === false);
  const creators = kept.filter((person) => person.judgement.role === 'creator').length;
  const engineers = kept.filter((person) => person.judgement.role === 'engineer').length;
  return {
    couldBuy: people.length - rest.length,
    creators,
    engineers,
    botsAndPromoters: rest.length - kept.length,
    others: kept.length - creators - engineers
  };
}

/** Buyers, most engaged first: who wrote the most, then who showed interest, then fit. */
export function rankBuyers(people: JudgedPerson[]): JudgedPerson[] {
  const writtenCount = (person: JudgedPerson) =>
    person.engagements.filter((engagement) => engagement.text !== '').length;
  return people
    .filter((person) => person.isBuyer === true)
    .sort((left, right) =>
      compareInOrder(
        writtenCount(right) - writtenCount(left),
        right.judgement.genuineInterest - left.judgement.genuineInterest,
        right.judgement.buyerScore - left.judgement.buyerScore
      )
    );
}

/**
 * The blurred rows of a public answer, from ranked buyers and the paraphrases written for
 * them (by the same index). A missing paraphrase says how they engaged instead.
 */
export function buildPreviews(rankedBuyers: JudgedPerson[], paraphrases: string[]): BuyerPreview[] {
  return rankedBuyers.slice(0, publicConfig.previewCount).map((person, index) => {
    const engagement = getPreviewEngagement(person);
    const kind = engagement !== undefined ? engagement.kind : 'repost';
    const text = engagement !== undefined ? engagement.text : '';
    const paraphrase = paraphrases[index];
    return {
      role: getPublicRole(person.title, person.judgement.role),
      kind,
      said:
        paraphrase !== undefined && paraphrase !== ''
          ? paraphrase
          : describeWithoutWords(kind, text)
    };
  });
}

type SummaryInput = {
  post: XPost;
  repostCount: number;
  replyCount: number;
  quoteCount: number;
  people: JudgedPerson[];
  paraphrases: string[];
  sellsTo: string;
  judgedAt: Date;
};

export function buildSummary(input: SummaryInput): PostSummary {
  return {
    post: buildPostCard(input.post),
    counts: {
      reposts: input.repostCount,
      replies: input.replyCount,
      quotes: input.quoteCount,
      people: input.people.length
    },
    breakdown: countBreakdown(input.people),
    previews: buildPreviews(rankBuyers(input.people), input.paraphrases),
    sellsTo: input.sellsTo,
    judgedAt: input.judgedAt.toISOString()
  };
}

/** The public part of an analysis: counts and previews, never the people. */
export function toSummary(analysis: PostAnalysis): PostSummary {
  return {
    post: analysis.post,
    counts: analysis.counts,
    breakdown: analysis.breakdown,
    previews: analysis.previews,
    sellsTo: analysis.sellsTo,
    judgedAt: analysis.judgedAt
  };
}

/** "GTM tools for B2B sales teams": the sells-to line as the answer shows it, without "a". */
export function describeSellsTo(sellsTo: string): string {
  const trimmed = sellsTo.trim().replace(/^(a|an)\s+/i, '');
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}
