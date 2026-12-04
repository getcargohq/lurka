import type { Engagement, EngagementKind, SourcePost, WrittenPost } from './engagement';

export type Role =
  | 'gtm'
  | 'executive'
  | 'engineer'
  | 'creator'
  | 'agency'
  | 'company'
  | 'personal'
  | 'unrelated'
  | 'bot';

/** What Jev answered about one person. Scores are probabilities from 0 to 1. */
export type Judgement = {
  role: Role;
  roleConfidence: number;
  buyerScore: number;
  genuineInterest: number;
};

/** The paid promoter check, run on likely buyers only. */
export type PromoterCheck = {
  wasChecked: boolean;
  isSetAside: boolean;
  reason: string;
  /** Of their last posts read: what they wrote themselves, and what they reposted. */
  originalPostCount: number;
  repostCount: number;
  /** Launches by other accounts they reposted or quoted in the week before the post. */
  launchesBoostedThisWeek: number;
};

/** Where a company name came from: an @mention in the bio, or the profile website. */
export type CompanySource = 'bio' | 'website';

export type Company = {
  /** How it is shown: `@northfold` from a bio, `Ledgerline` from a website. */
  name: string;
  /** Lowercased, without @, to group people at the same company. */
  key: string;
  domain: string;
  source: CompanySource;
};

/**
 * A work email, looked up after sign-in only. `notEligible` has no full name or company domain
 * to look with, so Reach them says DM on X.
 */
export type EmailStatus = 'notLooked' | 'notEligible' | 'pending' | 'found' | 'notFound';

/** What a person's panel can look up for them. */
export type ContactKind = 'email' | 'phone';

/** A phone, looked up only when the user asks for it on someone's panel. */
export type PhoneStatus = 'notLooked' | 'found' | 'notFound';

export type JudgedPerson = {
  handle: string;
  name: string;
  bio: string;
  title: string;
  company: Company | null;
  website: string;
  profileImageURL: string;
  followersCount: number;
  engagements: Engagement[];
  judgement: Judgement;
  promoter: PromoterCheck;
  isBuyer: boolean;
  email: string;
  emailStatus: EmailStatus;
  phone: string;
  phoneStatus: PhoneStatus;
};

/** The post as a result page shows it. */
export type PostCard = {
  postID: string;
  text: string;
  createdAt: string;
  viewCount: number;
  replyCount: number;
  repostCount: number;
  quoteCount: number;
  authorHandle: string;
  authorName: string;
  authorImageURL: string;
};

export type EngagementCounts = {
  reposts: number;
  replies: number;
  quotes: number;
  /** Everyone who engaged, once each. */
  engaged: number;
  /** The people sorted: everyone, or the most engaged up to the read's sort cap. */
  people: number;
};

/** Everyone who engaged, in the groups the public answer names. They add up to `people`. */
export type Breakdown = {
  couldBuy: number;
  creators: number;
  engineers: number;
  botsAndPromoters: number;
  others: number;
};

/**
 * One buyer as a public page may show them: a generic role and a paraphrase of what they
 * said, never a name and never their words.
 */
export type BuyerPreview = {
  role: string;
  kind: EngagementKind;
  said: string;
};

/** Everything a public page shows: counts and previews, never a person. */
export type PostSummary = {
  post: PostCard;
  counts: EngagementCounts;
  breakdown: Breakdown;
  /** Most engaged first, at most `publicConfig.previewCount`. */
  previews: BuyerPreview[];
  /** Who the people were sorted as buyers for: inferred from the author, or edited. */
  sellsTo: string;
  judgedAt: string;
};

/** A summary and the people behind it, kept only on the server and in the reader's workspace. */
export type PostAnalysis = PostSummary & {
  people: JudgedPerson[];
  creditsUsed: number;
};

/** One line of the live feed while a post is read: what Jev saw, never who. */
export type FeedItem = {
  description: string;
  verdict: 'couldBuy' | 'creator' | 'setAside' | 'other';
};

/** Where a read is, for the reading screen. */
export type ReadProgress = {
  stage: 'collecting' | 'sorting' | 'checking' | 'answer';
  peopleCount: number;
  sortedCount: number;
  candidateCount: number;
  checkedCount: number;
  buyerCount: number;
  setAsideCount: number;
  /** The latest few, newest last. */
  feed: FeedItem[];
};

export type ReadFailure = 'notReadable' | 'refused' | 'noCredits' | 'failed';

export type PublicResult =
  | { outcome: 'done'; summary: PostSummary }
  | { outcome: 'running'; startedAt: string; post: PostCard | null; progress: ReadProgress | null }
  | { outcome: 'failed'; reason: ReadFailure; message: string }
  | { outcome: 'queued'; place: number; isBudgetSpent: boolean }
  | { outcome: 'notRead' };

export type WorkspaceResult =
  | {
      outcome: 'done';
      analysis: PostAnalysis;
      /** Set when reading it again failed lately: the answer shown is the one before. */
      refreshFailure: { reason: ReadFailure; message: string } | null;
    }
  | {
      outcome: 'running';
      startedAt: string;
      post: PostCard | null;
      progress: ReadProgress | null;
    }
  | { outcome: 'failed'; reason: ReadFailure; message: string }
  | { outcome: 'notRead' };

/** Where a read was saved to the workspace model from. */
export type EngagerSource = 'app' | 'cli';

/** A post deleted in the app, kept so model rows Cargo still returns do not list it again. */
export type DeletedPost = {
  postID: string;
  deletedAt: string;
};

/** One post in the signed-in list. */
export type ReadPost = {
  post: PostCard;
  buyerCount: number;
  peopleCount: number;
  /** Everyone who engaged; more than `peopleCount` when only the most engaged were sorted. */
  engagedCount: number;
  sellsTo: string;
  judgedAt: string;
};

/** One read of a post: its people are the model rows of this post with this `judged_at`. */
export type ReadKey = {
  postID: string;
  judgedAt: string;
};

/**
 * An email or phone the app just found and wrote to the model, shown until Cargo's reads
 * return it: they lag writes by up to a minute. An empty value is a lookup that found nothing.
 */
export type RecentContact = {
  workspaceUuid: string;
  handle: string;
  kind: ContactKind;
  value: string;
  expiresAt: number;
};

export type EmailLookup = { firstName: string; lastName: string; companyDomain: string };

export type SummaryInput = {
  post: SourcePost;
  repostCount: number;
  replyCount: number;
  quoteCount: number;
  people: JudgedPerson[];
  /** Everyone who engaged, sorted or not. */
  engagedCount: number;
  paraphrases: string[];
  sellsTo: string;
  judgedAt: Date;
};

export type ReadingStep = {
  label: string;
  state: 'done' | 'now' | 'next';
  note: string;
};

export type RoleDefinition = {
  role: Role;
  /** The option Jev picks, exactly as asked. */
  option: string;
  description: string;
  /** How the breakdown names the group. */
  groupLabel: string;
};

export type PromoterCandidate = {
  handle: string;
  bio: string;
  followersCount: number;
};

/** What the check knows from someone's recent posts before Jev reads them. */
export type RecentActivity = {
  originals: WrittenPost[];
  reposts: WrittenPost[];
  launchesBoostedThisWeek: number;
};

export type JevQuestion =
  | {
      type: 'choice';
      id: string;
      instructions: string;
      options: { option: string; description: string }[];
    }
  | {
      type: 'noul';
      id: string;
      instructions: string;
      trueCriteria?: string;
      falseCriteria?: string;
    }
  | {
      type: 'score';
      id: string;
      instructions: string;
      levels: string[];
    };
