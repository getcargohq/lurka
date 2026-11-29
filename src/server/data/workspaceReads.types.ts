import type { Api } from '@cargo-ai/api';
import type { PostAnalysis, ReadPost, RecentContact, WorkspaceRunState } from '../../types';
import type { ResultStore } from '../store/resultStore.types';

/** One signed-in user's workspace, and what a request knows about it. */
export type WorkspaceContext = {
  api: Api;
  workspaceUuid: string;
  store: ResultStore;
  /** Every post the user checked, newest first, once per request. */
  getReadPosts: () => Promise<ReadPost[]>;
  /** Contacts this browser found in the last minutes, from its cookie. */
  cookieContacts: RecentContact[];
  /** Work that goes on after the response: Next's `after` in the app. */
  runInBackground: (task: () => Promise<void>) => void;
  getNow: () => number;
};

/** A post of the list with its store state and its people, from the model or just written. */
export type LoadedRead = {
  entry: ReadPost;
  run: WorkspaceRunState | null;
  analysis: PostAnalysis | null;
};

export type ContactLookup =
  | { outcome: 'found'; value: string }
  | { outcome: 'notFound'; message: string }
  | { outcome: 'refused'; message: string };

/** A lookup's answer, and the contact a browser keeps in its cookie when one was looked up. */
export type ContactLookupResult = { lookup: ContactLookup; recent: RecentContact | null };
