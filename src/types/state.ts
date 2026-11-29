import type { Api } from '@cargo-ai/api';

/** The Cargo state this workspace deploys into, and the version last deployed. */
export type StateRecord = {
  stateUuid: string;
  version: string;
};

/**
 * What Lurka keeps per workspace: the state it deploys into and the posts read. Cargo keeps
 * it as the OAuth app's meta, which only an OAuth sign-in may use, so local sign-in keeps it in
 * a file of the cache folder instead: its token reaches one workspace.
 */
export type AppMetaStore = {
  get: (key: string) => Promise<unknown>;
  set: (key: string, value: unknown) => Promise<void>;
};

export type StoredState = {
  uuid: string;
  workspaceUuid: string;
  contents: Record<string, unknown>;
  updatedAt: string | Date;
};

export type StateSession = {
  api: Api;
  apiURL: string;
  accessToken: string;
  workspaceUuid: string;
  appURL: string | undefined;
};

export type DeployRequest = {
  root: string;
  apiURL: string;
  accessToken: string;
  workspaceUuid: string;
  stateUuid: string;
};

export type DeployOutcome =
  | { isDeployed: true; created: number; updated: number; removed: number; started: number }
  | { isDeployed: false; error: string };
