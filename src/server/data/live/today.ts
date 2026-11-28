import { readFirstName } from '../../../lib/format';
import type {
  Contact,
  MomentSlug,
  Organization,
  OrganizationEvent,
  Priority,
  Settings,
  TodayItem,
  TodayList
} from '../../../types';

export const todayWindowDays = 7;
const callTodayWindowDays = 3;
const todayItemLimit = 10;

const callTodayMoments: MomentSlug[] = ['fan-changed-jobs', 'raised-money'];
const millisecondsPerDay = 86_400_000;

type TodaySettings = Pick<Settings, 'userName' | 'targetAccountCount' | 'moments'>;

type TodayInput = {
  organizations: Organization[];
  contacts: Contact[];
  events: OrganizationEvent[];
  eventContactIDs: Record<string, string>;
  settings: TodaySettings;
  now: Date;
};

function countDaysBetween(isoDate: string, now: Date): number {
  return (now.getTime() - new Date(isoDate).getTime()) / millisecondsPerDay;
}

export function choosePriority(event: OrganizationEvent, now: Date): Priority {
  const isRecent = countDaysBetween(event.occurredAt, now) <= callTodayWindowDays;
  return isRecent === true && callTodayMoments.includes(event.momentSlug) === true
    ? 'call-today'
    : 'worth-a-look';
}

export function findWhyNow(
  events: OrganizationEvent[],
  settings: TodaySettings,
  now: Date
): OrganizationEvent | null {
  const candidates = events.filter((event) => {
    const age = countDaysBetween(event.occurredAt, now);
    return settings.moments[event.momentSlug] === true && age >= 0 && age <= todayWindowDays;
  });
  const [latest] = candidates.sort((first, second) =>
    second.occurredAt.localeCompare(first.occurredAt)
  );
  return latest !== undefined ? latest : null;
}

export function choosePrimaryContact(
  contacts: Contact[],
  event: OrganizationEvent,
  eventContactIDs: Record<string, string>
): Contact | null {
  const organizationContacts = contacts.filter(
    (contact) => contact.organizationID === event.organizationID
  );
  const eventContactID = eventContactIDs[event.eventID];
  const eventContact = organizationContacts.find((contact) => contact.contactID === eventContactID);
  if (eventContact !== undefined) return eventContact;
  const [topContact] = organizationContacts.sort(
    (first, second) => second.leadScore - first.leadScore
  );
  return topContact !== undefined ? topContact : null;
}

function compareItems(first: TodayItem, second: TodayItem): number {
  if (first.priority !== second.priority) return first.priority === 'call-today' ? -1 : 1;
  const scoreOrder = second.organization.organizationScore - first.organization.organizationScore;
  return scoreOrder !== 0 ? scoreOrder : second.occurredAt.localeCompare(first.occurredAt);
}

export function buildTodayList(input: TodayInput): TodayList {
  const { organizations, contacts, events, eventContactIDs, settings, now } = input;
  const items: TodayItem[] = [];
  for (const organization of organizations) {
    const organizationEvents = events.filter(
      (event) => event.organizationID === organization.organizationID
    );
    const whyNow = findWhyNow(organizationEvents, settings, now);
    if (whyNow === null) continue;
    items.push({
      organization,
      contact: choosePrimaryContact(contacts, whyNow, eventContactIDs),
      priority: choosePriority(whyNow, now),
      reason: whyNow.summary,
      occurredAt: whyNow.occurredAt
    });
  }
  const shownItems = items.sort(compareItems).slice(0, todayItemLimit);
  return {
    userFirstName: readFirstName(settings.userName),
    items: shownItems,
    quietOrganizationCount: Math.max(0, settings.targetAccountCount - shownItems.length),
    foundCompanyCount: 0,
    week: { worthHelloCount: items.length, reachedCount: 0, repliedCount: 0 }
  };
}
