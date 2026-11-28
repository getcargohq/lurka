import type { OrganizationDetail, SuggestedMessage, TodayItem, TodayList } from '../../../types';
import { createSlug } from './fixtures/builders';
import type { FeaturedSeed } from './fixtures/featured';
import { featuredSeeds } from './fixtures/featured';
import type { DemoState } from './store';

function findFeaturedSeed(state: DemoState, organizationID: string): FeaturedSeed | null {
  const seed = featuredSeeds.find((candidate) => createSlug(candidate.name) === organizationID);
  if (seed === undefined) return null;
  return state.settings.moments[seed.momentSlug] === true ? seed : null;
}

function buildTodayItem(state: DemoState, seed: FeaturedSeed): TodayItem | null {
  const organizationID = createSlug(seed.name);
  const organization = state.organizations.find(
    (candidate) => candidate.organizationID === organizationID
  );
  const contact = state.contacts.find((candidate) => candidate.organizationID === organizationID);
  const event = state.events.find(
    (candidate) =>
      candidate.organizationID === organizationID && candidate.momentSlug === seed.momentSlug
  );
  if (organization === undefined || contact === undefined || event === undefined) return null;
  return {
    organization,
    contact,
    priority: seed.priority,
    reason: seed.reason,
    occurredAt: event.occurredAt
  };
}

export function buildTodayList(state: DemoState): TodayList {
  const items = featuredSeeds
    .filter((seed) => state.settings.moments[seed.momentSlug] === true)
    .map((seed) => buildTodayItem(state, seed))
    .filter((item): item is TodayItem => item !== null);
  const firstName = state.settings.userName.split(' ')[0];
  return {
    userFirstName: firstName !== undefined ? firstName : state.settings.userName,
    items,
    quietOrganizationCount: state.settings.targetAccountCount - items.length,
    foundCompanyCount: 0,
    week: { worthHelloCount: 13 + items.length, reachedCount: 9, repliedCount: 3 }
  };
}

export function buildSuggestedMessage(
  state: DemoState,
  organizationID: string
): SuggestedMessage | null {
  const seed = findFeaturedSeed(state, organizationID);
  if (seed === null) return null;
  const storedVariant = state.messageVariantByOrganizationID[organizationID];
  const variantIndex = (storedVariant !== undefined ? storedVariant : 0) % seed.messages.length;
  const text = seed.messages[variantIndex];
  return { text: text !== undefined ? text : '', variantIndex };
}

export function buildOrganizationDetail(
  state: DemoState,
  organizationID: string
): OrganizationDetail | null {
  const organization = state.organizations.find(
    (candidate) => candidate.organizationID === organizationID
  );
  if (organization === undefined) return null;
  const seed = findFeaturedSeed(state, organizationID);
  const events = state.events
    .filter(
      (event) =>
        event.organizationID === organizationID && state.settings.moments[event.momentSlug] === true
    )
    .sort((first, second) => second.occurredAt.localeCompare(first.occurredAt));
  const whyNowEvent =
    seed !== null ? events.find((event) => event.momentSlug === seed.momentSlug) : undefined;
  const whyNow = whyNowEvent !== undefined ? whyNowEvent : null;
  const contacts = state.contacts
    .filter((contact) => contact.organizationID === organizationID)
    .sort((first, second) => second.leadScore - first.leadScore);
  const primaryContact =
    seed !== null ? contacts.find((contact) => contact.name === seed.contactName) : undefined;
  const feedback = state.feedbackByOrganizationID[organizationID];
  return {
    organization,
    priority: seed !== null ? seed.priority : null,
    whyNow,
    whyNowReason: seed !== null ? seed.whyNow : null,
    suggestedMessage: buildSuggestedMessage(state, organizationID),
    recentEvents: events.filter((event) => whyNow === null || event.eventID !== whyNow.eventID),
    contacts,
    primaryContact: primaryContact !== undefined ? primaryContact : null,
    feedback: feedback !== undefined ? feedback : null
  };
}
