import type {
  Breakdown,
  EmailStatus,
  EngagementKind,
  PostCard,
  ReadProgress,
  Role
} from '../../../types';

export type FixturePost = {
  card: PostCard;
  breakdown: Breakdown;
  sellsTo: string;
};

export type Counts = { views: number; replies: number; reposts: number; quotes: number };

export type FixtureReadOptions = {
  onProgress: (progress: ReadProgress) => void;
  onPost: (post: PostCard) => void;
};

export type SampleEngagement = {
  postID: string;
  kind: EngagementKind;
  text: string;
  daysAgo: number;
};

export type SamplePerson = {
  name: string;
  handle: string;
  bio: string;
  website: string;
  role: Role;
  followersCount: number;
  email: string;
  emailStatus: EmailStatus;
  engagements: SampleEngagement[];
};

export type SampleProfile = [
  name: string,
  handle: string,
  bio: string,
  website: string,
  role: Role
];
