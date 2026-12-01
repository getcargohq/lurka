import type { BotAccount, BotLimits, BotXClient, PublicResult, PublicStart } from '../../types';
import type { ResultStore } from '../store/resultStore.types';

/** Everything one tick of the reply bot touches, so a test can hand it fakes. */
export type BotTickDependencies = {
  client: BotXClient;
  store: ResultStore;
  account: BotAccount;
  limits: BotLimits;
  startRead: (postID: string) => Promise<PublicStart>;
  getResult: (postID: string) => Promise<PublicResult>;
  getAnswerURL: (postID: string) => string;
  log: (line: string) => void;
  now: number;
};
