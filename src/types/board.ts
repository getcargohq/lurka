import type {
  Company,
  EmailStatus,
  JudgedPerson,
  PhoneStatus,
  PostAnalysis,
  Role
} from './analysis';
import type { EngagementKind } from './engagement';

/** One thing a person did on one of the user's posts. */
export type BoardEngagement = {
  postID: string;
  postText: string;
  kind: EngagementKind;
  /** Their reply or quote on X, empty for a repost. */
  replyID: string;
  text: string;
  at: string;
};

/** Someone who could buy, across every post the user checked. */
export type BoardPerson = {
  handle: string;
  name: string;
  bio: string;
  title: string;
  role: Role;
  company: Company | null;
  /** The profile's website, which an email lookup can take a company domain from. */
  website: string;
  profileImageURL: string;
  followersCount: number;
  email: string;
  emailStatus: EmailStatus;
  phone: string;
  phoneStatus: PhoneStatus;
  /** 0 to 100: more and newer replies and quotes count more. */
  warmth: number;
  /** Newest first. */
  engagements: BoardEngagement[];
  postIDs: string[];
  /** Why they could buy, three at most. */
  reasons: string[];
};

export type CompanyGroup = {
  key: string;
  name: string;
  domain: string;
  /** How many people named it in a bio, and how many through their profile website. */
  bioCount: number;
  websiteCount: number;
  warmth: number;
  /** Warmest first. */
  people: BoardPerson[];
};

export type PeopleStats = {
  couldBuy: number;
  cameBack: number;
  companiesNamed: number;
  workEmails: number;
};

export type PostsStats = {
  postsChecked: number;
  bestPost: { buyerCount: number; createdAt: string } | null;
  /** From 0 to 1: buyers over everyone who engaged, across posts. */
  averageShare: number;
  views: number;
};

export type Board = {
  people: BoardPerson[];
  companies: CompanyGroup[];
  /** People who name no company: they stay in the other tabs only. */
  withoutCompanyCount: number;
  stats: PeopleStats;
};

/** One engagement as warmth counts it: what it was, when, and whether it showed interest. */
export type WarmthEngagement = {
  kind: EngagementKind;
  at: string;
  hasInterest: boolean;
};

export type Appearance = { analysis: PostAnalysis; person: JudgedPerson };
