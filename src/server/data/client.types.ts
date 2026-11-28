import type {
  ConnectionSlug,
  ConnectorChoice,
  Contact,
  ContactDetail,
  ContactListQuery,
  ImportResult,
  IndustryOption,
  Organization,
  OrganizationDetail,
  OrganizationListQuery,
  Page,
  PersonalDailyList,
  PersonalDailyListDestination,
  RecordImport,
  ResponseCookie,
  Settings,
  SettingsUpdate,
  Signal,
  SignalDraft,
  SlackDestination,
  SuggestedMessage,
  TodayList
} from '../../types';

export type CargoClient = {
  getToday: () => Promise<TodayList>;
  listOrganizations: (
    query: OrganizationListQuery,
    recentSaves?: RecentSaves
  ) => Promise<Page<Organization>>;
  listIndustries: () => Promise<IndustryOption[]>;
  getOrganization: (organizationID: string) => Promise<OrganizationDetail | null>;
  saveOrganization: (organizationID: string, shouldSave: boolean) => Promise<Organization | null>;
  addOrganizationToCRM: (organizationID: string) => Promise<Organization | null>;
  recordFeedback: (organizationID: string, isUseful: boolean) => Promise<boolean>;
  writeFirstMessage: (organizationID: string) => Promise<SuggestedMessage | null>;
  rewriteMessage: (
    organizationID: string,
    currentMessage?: SuggestedMessage | null
  ) => Promise<SuggestedMessage | null>;
  listContacts: (query: ContactListQuery) => Promise<Page<Contact>>;
  getContact: (contactID: string) => Promise<ContactDetail | null>;
  getSettings: () => Promise<Settings>;
  updateSettings: (update: SettingsUpdate) => Promise<Settings>;
  /** Creates the signal when signalID is null. Returns every signal after the change. */
  saveSignal: (draft: SignalDraft, signalID: string | null) => Promise<Signal[]>;
  removeSignal: (signalID: string) => Promise<Signal[]>;
  savePersonalDailyList: (list: PersonalDailyListInput) => Promise<PersonalDailyList>;
  /** Null follows the workspace's default. Returns every tool's connectors after the change. */
  pickConnector: (
    slug: ConnectionSlug,
    connectorUuid: string | null
  ) => Promise<Record<ConnectionSlug, ConnectorChoice>>;
  /** Slack channels and people, through the Slack connector Tiltly uses. */
  listSlackDestinations: () => Promise<SlackDestination[]>;
  importRecords: (recordImport: RecordImport) => Promise<ImportResult>;
};

export type PersonalDailyListInput = {
  isEnabled: boolean;
  hour: number;
  timeZone: string;
  destination: PersonalDailyListDestination;
};

export type CargoReads = Pick<
  CargoClient,
  | 'getToday'
  | 'listOrganizations'
  | 'listIndustries'
  | 'getOrganization'
  | 'listContacts'
  | 'getContact'
  | 'getSettings'
>;

export type RecentSaves = {
  savedOrganizationIDs: string[];
  unsavedOrganizationIDs: string[];
};

export type CargoSession = {
  client: CargoClient;
  getResponseCookies: () => ResponseCookie[];
};
