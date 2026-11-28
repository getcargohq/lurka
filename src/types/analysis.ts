import type { EngagementKind } from './x';

export type Role = 'gtm' | 'founder' | 'engineer' | 'creator' | 'agency' | 'unrelated' | 'bot';

/** What Jev answered about one person. Scores are probabilities from 0 to 1. */
export type Judgement = {
  role: Role;
  roleConfidence: number;
  buyerScore: number;
  genuineInterest: number;
};

export type PromoterCheck = {
  isSetAside: boolean;
  reason: string;
};

export type JudgedPerson = {
  handle: string;
  name: string;
  bio: string;
  title: string;
  company: string;
  website: string;
  profileImageURL: string;
  followersCount: number;
  engagements: EngagementKind[];
  texts: string[];
  judgement: Judgement;
  promoter: PromoterCheck;
  isBuyer: boolean;
  /** Null until enriched, and when no work email was found. */
  email: string | null;
};

export type RoleCount = {
  role: Role;
  count: number;
};

/** The post as a result page shows it. */
export type PostCard = {
  postID: string;
  text: string;
  createdAt: string;
  viewCount: number;
  likeCount: number;
  authorHandle: string;
  authorName: string;
};

export type EngagementCounts = {
  reposts: number;
  replies: number;
  quotes: number;
  people: number;
};

/** Everything a public page shows: counts only, never a person. */
export type PostSummary = {
  post: PostCard;
  counts: EngagementCounts;
  roles: RoleCount[];
  buyerCount: number;
  setAsideCount: number;
  /** Who the people were judged as buyers for: inferred from the author, or edited. */
  sellsTo: string;
  judgedAt: string;
};

/** A summary and the people behind it, kept only in the workspace that read the post. */
export type PostAnalysis = PostSummary & {
  people: JudgedPerson[];
};

/** Where a read is, for the live progress line. Counts are known from the stage they appear in. */
export type ReadProgress = {
  stage: 'post' | 'people' | 'judging' | 'emails' | 'saving';
  peopleCount: number;
  judgedCount: number;
};

export type PublicResult =
  | { outcome: 'done'; summary: PostSummary }
  | { outcome: 'running'; startedAt: string; progress: ReadProgress | null }
  | { outcome: 'failed'; message: string }
  | { outcome: 'notRead' };

export type WorkspaceResult =
  | { outcome: 'done'; analysis: PostAnalysis }
  | { outcome: 'running'; startedAt: string; progress: ReadProgress | null }
  | { outcome: 'failed'; message: string }
  | { outcome: 'notRead' };

/** One post in the signed-in list. */
export type ReadPost = {
  post: PostCard;
  buyerCount: number;
  peopleCount: number;
  sellsTo: string;
  judgedAt: string;
};
