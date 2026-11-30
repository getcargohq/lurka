import type { PostCard } from './analysis';

/** What a share cover says: an answer, nobody who could buy, a post not read yet, or the site. */
export type Cover =
  | { kind: 'answer'; post: PostCard; couldBuy: number; engaged: number }
  | { kind: 'none'; post: PostCard; engaged: number }
  | { kind: 'pending'; post: PostCard | null }
  | { kind: 'site' };
