import type {
  EngagementKind,
  JudgedPerson,
  PostAnalysis,
  PostCard,
  PostSummary,
  Role,
  RoleCount,
  XPost
} from '../types';
import { readRoleGroupLabel, roleDefinitions } from './roles';

/** Every role with its count, the largest group first. */
export function countRoles(roles: Role[]): RoleCount[] {
  return roleDefinitions
    .map((definition) => ({
      role: definition.role,
      count: roles.filter((role) => role === definition.role).length
    }))
    .sort((left, right) => right.count - left.count);
}

export function buildPostCard(post: XPost): PostCard {
  return {
    postID: post.postID,
    text: post.text,
    createdAt: post.createdAt,
    viewCount: post.viewCount,
    likeCount: post.likeCount,
    authorHandle: post.author.handle,
    authorName: post.author.name
  };
}

type SummaryInput = {
  post: XPost;
  repostCount: number;
  replyCount: number;
  quoteCount: number;
  people: JudgedPerson[];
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
    roles: countRoles(input.people.map((person) => person.judgement.role)),
    buyerCount: input.people.filter((person) => person.isBuyer === true).length,
    setAsideCount: input.people.filter((person) => person.promoter.isSetAside === true).length,
    sellsTo: input.sellsTo,
    judgedAt: input.judgedAt.toISOString()
  };
}

/** The public part of an analysis: the counts, never the people. */
export function toSummary(analysis: PostAnalysis): PostSummary {
  return {
    post: analysis.post,
    counts: analysis.counts,
    roles: analysis.roles,
    buyerCount: analysis.buyerCount,
    setAsideCount: analysis.setAsideCount,
    sellsTo: analysis.sellsTo,
    judgedAt: analysis.judgedAt
  };
}

const engagementLabels: Record<EngagementKind, string> = {
  repost: 'Reposted',
  reply: 'Replied',
  quote: 'Quoted'
};

export function describeEngagements(engagements: EngagementKind[]): string {
  return engagements
    .map((kind, index) =>
      index === 0 ? engagementLabels[kind] : engagementLabels[kind].toLowerCase()
    )
    .join(', ');
}

/** One plain line on why someone counts as a buyer. */
export function describeFit(person: JudgedPerson): string {
  const role = readRoleGroupLabel(person.judgement.role).replace(/s$/, '');
  const parts = [role !== 'Other' ? role : 'Works at a matching company'];
  if (person.company !== '') parts.push(`at ${person.company}`);
  const sentence = parts.join(' ');
  return person.judgement.genuineInterest >= 0.5
    ? `${sentence}. Wrote about the product itself.`
    : `${sentence}.`;
}

/** Buyers first by fit score, then everyone else. */
export function sortBuyers(people: JudgedPerson[]): JudgedPerson[] {
  return people
    .filter((person) => person.isBuyer === true)
    .sort((left, right) => right.judgement.buyerScore - left.judgement.buyerScore);
}
