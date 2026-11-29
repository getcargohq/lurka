import type { BotAccount, BotLimits, BotXClient, PublicResult } from '../../types';
import type { ResultStore } from '../store/resultStore.types';

/** Everything one tick of the reply bot touches, so a test can hand it fakes. */
export type BotTickDependencies = {
  client: BotXClient;
  store: ResultStore;
  account: BotAccount;
  limits: BotLimits;
  startRead: (
    postID: string
  ) => Promise<{ outcome: 'started' | 'answered' | 'queued' | 'refused' }>;
  getResult: (postID: string) => Promise<PublicResult>;
  getAnswerURL: (postID: string) => string;
  now: number;
};
