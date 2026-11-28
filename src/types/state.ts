import type { ConnectionSlug } from './common';

/** A trigger a tool already has, kept as it is by a deploy. */
export type ToolTriggerSnapshot = {
  name: string;
  cron: string;
  data: Record<string, unknown>;
};

/**
 * What a deploy needs to know about the workspace before it declares anything:
 * which integrations are connected (the CRM and Slack decide what is deployed),
 * the triggers each tool has now, which the app wrote from people's settings
 * and a deploy must keep, and the connector picked for a tool when it is not
 * the workspace's default.
 */
export type WorkspaceSnapshot = {
  integrationSlugs: string[];
  toolTriggers: Record<string, ToolTriggerSnapshot[]>;
  connectorPicks: Partial<Record<ConnectionSlug, string>>;
};

/** The Cargo state this workspace deploys into, and the version last deployed. */
export type StateRecord = {
  stateUuid: string;
  version: string;
};
