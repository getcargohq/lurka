import { countDaysSince } from '../../../lib/format';
import type {
  Activity,
  Contact,
  ContactDetail,
  ContactListQuery,
  ContactView,
  Page
} from '../../../types';
import { createDateDaysAgo } from './fixtures/builders';
import { activitySummaries, signalLabels } from './fixtures/names';
import { createRandom, hashText, pickInteger, pickOne } from './fixtures/random';
import type { DemoState } from './store';

const activeDayLimit = 14;
const inactiveDayLimit = 45;
function buildActivities(contact: Contact): Activity[] {
  const random = createRandom(hashText(contact.contactID));
  const activityCount = Math.min(contact.activityCount, 12);
  const firstDay = countDaysSince(contact.lastActiveAt);
  return Array.from({ length: activityCount }, (_unused, index) => {
    const signalLabel = pickOne(random, signalLabels);
    return {
      activityID: `${contact.contactID}-${index}`,
      contactID: contact.contactID,
      organizationID: contact.organizationID,
      signalLabel,
      summary: pickOne(
        random,
        activitySummaries[signalLabel] !== undefined ? activitySummaries[signalLabel] : []
      ),
      occurredAt: createDateDaysAgo(firstDay + index * pickInteger(random, 1, 6))
    };
  }).sort((first, second) => second.occurredAt.localeCompare(first.occurredAt));
}

function matchView(contact: Contact, view: ContactView): boolean {
  const dayCount = countDaysSince(contact.lastActiveAt);
  if (view === 'new-and-active') return dayCount <= activeDayLimit;
  if (view === 'recently-inactive') return dayCount > inactiveDayLimit;
  return true;
}

export function listContactPage(state: DemoState, query: ContactListQuery): Page<Contact> {
  const loweredSearch = query.search.trim().toLowerCase();
  const sortKey = query.view === 'most-active' ? 'activityCount' : 'leadScore';
  const matches = state.contacts
    .filter(
      (contact) =>
        matchView(contact, query.view) === true &&
        `${contact.name} ${contact.organizationName} ${contact.title}`
          .toLowerCase()
          .includes(loweredSearch) === true
    )
    .sort((first, second) => second[sortKey] - first[sortKey]);
  return {
    items: matches.slice(query.offset, query.offset + query.limit),
    totalCount: matches.length
  };
}

export function buildContactDetail(state: DemoState, contactID: string): ContactDetail | null {
  const contact = state.contacts.find((candidate) => candidate.contactID === contactID);
  if (contact === undefined) return null;
  const organization = state.organizations.find(
    (candidate) => candidate.organizationID === contact.organizationID
  );
  if (organization === undefined) return null;
  return {
    contact,
    organization,
    activities: buildActivities(contact),
    relatedContacts: state.contacts
      .filter(
        (candidate) =>
          candidate.organizationID === contact.organizationID && candidate.contactID !== contactID
      )
      .slice(0, 5)
  };
}
