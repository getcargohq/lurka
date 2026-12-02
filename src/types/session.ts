import type { Api } from '@cargo-ai/api';
import type { StateSession } from './state';

export type CargoUser = {
  firstName: string;
  name: string;
  email: string;
};

export type WorkspaceOption = {
  uuid: string;
  name: string;
};

export type WorkspacePage = {
  workspaces: WorkspaceOption[];
  hasMore: boolean;
};

export type Credits = {
  /** Everything the workspace can still spend: the plan's credits left plus those bought. */
  left: number;
  /** The plan's credits left this period, and how many it gives. */
  planRemaining: number;
  planIncluded: number;
  /** Credits bought on top of the plan, which do not reset. */
  additional: number;
  /** When the plan's credits refill. */
  resetsAt: string;
  /** Cargo's buy page without a token, opened when none can be minted. */
  buyURL: string;
};

/** What the app sidebar shows about who is signed in. */
export type ShellAccount = {
  userName: string;
  workspaceName: string;
  isFixtures: boolean;
  /** Null for someone Cargo shows no billing to. */
  credits: Credits | null;
  postCount: number;
  peopleCount: number;
};

/** The public header's account part: a way to sign in, or back into the app. */
export type FrameAccount = { isSignedIn: false; signInHref: string } | { isSignedIn: true };

/** Who the request acts as: test fixtures, nobody, or a signed-in person and their workspace. */
export type CurrentSession =
  | { outcome: 'fixtures' }
  | { outcome: 'signedOut' }
  | { outcome: 'notPicked'; accessToken: string }
  | { outcome: 'picked'; accessToken: string; session: StateSession };

export type LiveSession = { accessToken: string; user: CargoUser };

export type ListedWorkspaces =
  | { outcome: 'signedOut' }
  | ({ outcome: 'listed'; selectedUuid: string | undefined } & WorkspacePage);

export type ChosenWorkspace = { outcome: 'chosen'; isDeployed: boolean } | { outcome: 'refused' };

export type CreatedWorkspace =
  | { outcome: 'created'; uuid: string }
  | { outcome: 'refused'; message: string };

export type WorkspaceAccess =
  | { outcome: 'fixtures' }
  | { outcome: 'live'; api: Api; workspaceUuid: string };

export type Settings = {
  isFixtures: boolean;
  userName: string;
  email: string;
  workspaceName: string;
  credits: Credits | null;
  sellsTo: string;
};

/**
 * Who is looking: signed out, signed in but with no workspace ready yet, or ready. On test fixtures
 * data "signing in" is a cookie, so the unlocked list can be seen without Cargo.
 */
export type Viewer =
  | { outcome: 'signedOut'; isFixtures: boolean }
  | { outcome: 'needsWorkspace'; firstName: string }
  | { outcome: 'ready'; firstName: string; isFixtures: boolean };

export type CreditCounts = {
  subscriptionAvailableCreditsCount: number;
  subscriptionCreditsUsedCount: number;
  additionalAvailableCreditsCount: number;
};
