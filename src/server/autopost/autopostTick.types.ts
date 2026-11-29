import type {
  AutopostLimits,
  AutopostXClient,
  BotAccount,
  PublicResult,
  PublicStart
} from '../../types';
import type { ResultStore } from '../store/resultStore.types';

/** Everything one autopost tick touches, so a test can hand it fakes. */
export type AutopostTickDependencies = {
  client: AutopostXClient;
  store: ResultStore;
  account: BotAccount;
  limits: AutopostLimits;
  /** Search and log, but start no read and post nothing. */
  isDryRun: boolean;
  startRead: (postID: string) => Promise<PublicStart>;
  getResult: (postID: string) => Promise<PublicResult>;
  getAnswerURL: (postID: string) => string;
  log: (line: string) => void;
  now: number;
};
