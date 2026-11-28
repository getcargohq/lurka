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
  /** Cargo's billing settings, where more are bought. */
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
