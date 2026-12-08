import type {
  LaunchCandidate,
  LaunchConfirmation,
  PublicResult,
  PublicStart,
  SeedLimits
} from '../../types';
import type { ResultStore } from '../store/resultStore.types';

/** Everything one seed tick touches, so a test can hand it fakes. */
export type SeedTickDependencies = {
  store: ResultStore;
  /** The handles to seed, in order, from LURKA_SEED_HANDLES. */
  handles: string[];
  limits: SeedLimits;
  /** `x.getUserPosts` for one handle: its raw output, or a throw. */
  getUserPosts: (handle: string) => Promise<unknown>;
  /** The posts, of those given, a model calls a product launch by its maker. */
  checkLaunches: (candidates: LaunchCandidate[]) => Promise<LaunchConfirmation[]>;
  startRead: (postID: string) => Promise<PublicStart>;
  /** The public answer as it stands, without moving the line. */
  getResult: (postID: string) => Promise<PublicResult>;
  /** Reads the public line can still start today under its daily budget. */
  getPublicReadsLeft: () => Promise<number>;
  now: number;
};
