import type { ConnectionSlug, MomentSlug } from './common';
import type { RequestState } from './requests';
import type { LeadScoreSettings, OrganizationScoreSettings } from './scores';
import type { Signal, SignalDraft } from './signals';

/** Instant alerts: a company that needs a call today, posted in Slack. */
export type Alerts = {
  isEnabled: boolean;
  /** The Slack id of the channel or person alerts are posted to. */
  slackChannel: string;
  /** How Slack names it, as picked: "#sales", "@Ada Lovelace". */
  slackChannelLabel: string;
  /** The zone alerts count "once per company per day" in. */
  timeZone: string;
};

/**
 * What the workspace has left to spend, as Cargo's billing counts it: the
 * plan's credits for this period minus what was used, plus credits bought on
 * top, which do not reset.
 */
export type Credits = {
  left: number;
  planRemaining: number;
  planIncluded: number;
  additional: number;
  /** When the plan's credits refill. */
  resetsAt: string;
  /** Cargo's billing settings, where more are bought. */
  buyURL: string;
};

/** Where one person's daily list goes: Cargo's email to them, or Slack. */
export type PersonalDailyListDestination =
  | { kind: 'email' }
  /** A Slack channel or person, by id, with how Slack names it. */
  | { kind: 'slack'; channelId: string; channelLabel: string };

/** One person's daily list, sent by Cargo each day at their hour, in their time zone. */
export type PersonalDailyList = {
  isEnabled: boolean;
  /** Local hour, 0-23. */
  hour: number;
  /** The zone it is sent in, once it was ever saved. */
  timeZone: string | null;
  destination: PersonalDailyListDestination;
};

/** Someone in the Cargo workspace, as the Members card shows them. */
export type WorkspaceMember = {
  uuid: string;
  name: string;
  email: string;
  picture: string | null;
  /** The role's name in Cargo, or null without one. */
  role: string | null;
};

/** A tool's connectors in the workspace, and the one Tiltly uses. */
export type ConnectorChoice = {
  choices: { uuid: string; name: string; isDefault: boolean }[];
  /** Null when the workspace has none. */
  inUse: { uuid: string; name: string } | null;
  /** True unless a connector was picked, which then stays in use. */
  isFollowingDefault: boolean;
};

export type Settings = {
  userName: string;
  userFirstName: string;
  /** The photo Cargo holds for the signed-in person, or null. */
  userPicture: string | null;
  workspaceName: string;
  connections: Record<ConnectionSlug, boolean>;
  connectURL: string | null;
  /** The workspace in Cargo's web app; null on demo data. */
  workspaceURL: string | null;
  /** Null when Cargo could not say. */
  personalDailyList: PersonalDailyList | null;
  /** Null when Cargo shows this person no billing: only admins see it. */
  credits: Credits | null;
  /** Null when Cargo would not list them. */
  members: WorkspaceMember[] | null;
  /** For each tool, the workspace's connectors and the one Tiltly uses. */
  connectorChoices: Record<ConnectionSlug, ConnectorChoice>;
  /** Cargo's logo for each tool, as SVG markup; a tool Cargo did not answer for is left out. */
  connectionLogos: Partial<Record<ConnectionSlug, string>>;
  /** The moments the signals feed: followed exactly when a signal feeds them. */
  moments: Record<MomentSlug, boolean>;
  alerts: Alerts;
  /** The workspace's Cargo Signals models the app built. */
  signals: Signal[];
  sellerDescription: string;
  scores: ScoreSettings;
  targetAccountCount: number;
  isDemo: boolean;
  canSignOut: boolean;
};

export type ScoreSettings = {
  organization: OrganizationScoreSettings;
  lead: LeadScoreSettings;
};

export type SettingsUpdate = {
  /** Only the demo keeps these: a live workspace reads them from Cargo. */
  connections?: Partial<Record<ConnectionSlug, boolean>>;
  alerts?: Partial<Alerts>;
  sellerDescription?: string;
  scores?: Partial<ScoreSettings>;
};

export type SettingsSaveWaiter = {
  resolve: (settings: Settings) => void;
  reject: (error: unknown) => void;
};

export type QueuedSettingsSave = {
  update: SettingsUpdate;
  waiters: SettingsSaveWaiter[];
};

export type SettingsSaveQueue = {
  save: (update: SettingsUpdate) => Promise<Settings>;
  isBusy: () => boolean;
};

export type SettingsEditor = RequestState<Settings> & {
  saveSettings: (update: SettingsUpdate) => Promise<void>;
  recheckSettings: () => Promise<void>;
  /** Creates the signal when signalID is null. True once saved. */
  saveSignal: (draft: SignalDraft, signalID: string | null) => Promise<boolean>;
  removeSignal: (signalID: string) => Promise<boolean>;
};

export type SettingsTab = 'you' | 'project' | 'workspace';
