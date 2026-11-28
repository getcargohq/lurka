import type { ScoreBand } from './common';
import type { Organization } from './organizations';

export type ContactView = 'all' | 'new-and-active' | 'recently-inactive' | 'most-active';

export type ContactListQuery = {
  view: ContactView;
  search: string;
  limit: number;
  offset: number;
  pageNumber: number;
};

export type ContactListSearch = Pick<ContactListQuery, 'view' | 'search' | 'pageNumber'>;

export type Contact = {
  contactID: string;
  organizationID: string;
  organizationName: string;
  name: string;
  title: string;
  email: string;
  location: string;
  linkedinURL: string;
  leadScore: number;
  scoreBand: ScoreBand;
  tags: string[];
  keyFactors: string[];
  relationshipNote: string | null;
  joinedOrganizationAt: string | null;
  lastActiveAt: string;
  activityCount: number;
};

export type Activity = {
  activityID: string;
  contactID: string;
  organizationID: string;
  signalLabel: string;
  summary: string;
  occurredAt: string;
};

export type ContactDetail = {
  contact: Contact;
  organization: Organization;
  activities: Activity[];
  relatedContacts: Contact[];
};

export type ContactListNavigation = {
  showContacts: (search: ContactListSearch) => void;
};
