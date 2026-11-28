import type { Alerts } from './settings';

export type LocalMoment = {
  day: string;
  weekday: number;
  minuteOfDay: number;
};

export type SlackChannel = {
  id: string;
  name: string;
};

/** A Slack channel or person to post to, as Slack's list in Cargo names it. */
export type SlackDestination = {
  id: string;
  label: string;
  /** "Public channels", "Private channels" or "Users". */
  group: string;
};

export type SlackUser = {
  id: string;
  name: string;
  realName: string;
};

export type DeliveryEmail = {
  subject: string;
  bodyHTML: string;
  bodyText: string;
};

export type DeliveryTrigger = {
  name: string;
  cron: string;
  data: Alerts;
};

export type DeliveryRecords = {
  organizationRecords: Record<string, unknown>[];
  contactRecords: Record<string, unknown>[];
  eventRecords: Record<string, unknown>[];
  now: Date;
};

export type AlertsInput = {
  alerts: Alerts;
};

export type EventRecordsInput = {
  eventRecords: Record<string, unknown>[];
};

export type AlertMessagesInput = Omit<DeliveryRecords, 'now'> & {
  appURL: string;
  organizationID: string;
};

export type SlackDestinationInput = {
  requested: string;
  channels: SlackChannel[];
  users: SlackUser[];
  destinations: string;
};
