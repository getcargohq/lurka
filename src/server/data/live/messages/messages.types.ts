import type { Api } from '@cargo-ai/api';
import type { OrganizationDetail, Settings, SuggestedMessage } from '../../../../types';
import type { Row } from '../queries/rows';
import type { ModelSlug } from '../writes/writes.types';

export type MessageRequest = {
  detail: OrganizationDetail;
  repName: string;
  sellerDescription: string;
  currentMessage: SuggestedMessage | null;
};

export type LiveMessageDependencies = {
  api: Api;
  runQuery: (query: string) => Promise<Row[]>;
  getOrganization: (organizationID: string) => Promise<OrganizationDetail | null>;
  getSettings: () => Promise<Settings>;
  getModelUUID: (slug: ModelSlug) => Promise<string>;
};

export type LiveMessages = {
  writeFirstMessage: (organizationID: string) => Promise<SuggestedMessage | null>;
  rewriteMessage: (
    organizationID: string,
    currentMessage?: SuggestedMessage | null
  ) => Promise<SuggestedMessage | null>;
};

export type InstructResult = {
  run?: { status?: string; errorMessage?: string | null };
  runContext?: { action?: { answer?: unknown } };
};
