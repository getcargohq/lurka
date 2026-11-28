import type { Organization, SuggestedMessage } from '../../../types';

export type OrganizationChanges = Partial<
  Pick<Organization, 'isSaved' | 'isInCRM' | 'crmOwnerName'>
>;

export type RecentWritePart = {
  key: string;
  write: RecentWrite<unknown>;
  writes: RecentWrites;
};

export type RecentWrite<Changes> = {
  changes: Changes;
  expiresAt: number;
};

export type RecentWrites = {
  organizations: Record<string, RecentWrite<OrganizationChanges>>;
  feedback: Record<string, RecentWrite<boolean>>;
  messages: Record<string, RecentWrite<SuggestedMessage>>;
};
