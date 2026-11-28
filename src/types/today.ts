import type { Priority } from './common';
import type { Contact } from './contacts';
import type { Organization } from './organizations';
import type { Settings } from './settings';

export type TodayItem = {
  organization: Organization;
  priority: Priority;
  reason: string;
  occurredAt: string;
  contact: Contact | null;
};

export type WeekSummary = {
  worthHelloCount: number;
  reachedCount: number;
  repliedCount: number;
};

export type TodayList = {
  userFirstName: string;
  items: TodayItem[];
  quietOrganizationCount: number;
  /** Companies the signals found that Cargo is still matching; counted only while Today is empty. */
  foundCompanyCount: number;
  week: WeekSummary;
};

export type HomeData = {
  settings: Settings;
  todayRequest: Promise<TodayList>;
};
