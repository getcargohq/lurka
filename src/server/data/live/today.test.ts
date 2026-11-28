import { describe, expect, it } from 'vitest';
import type { Contact, Organization, OrganizationEvent } from '../../../types';
import { readAlerts } from './settings/appSettings';
import { buildTestSettings, everyMomentFollowed } from './settings/settings.fixtures';
import { buildTodayList } from './today';

const now = new Date('2026-11-18T12:00:00.000Z');

function daysAgo(dayCount: number): string {
  return new Date(now.getTime() - dayCount * 86_400_000).toISOString();
}

function buildOrganization(organizationID: string, organizationScore: number): Organization {
  return {
    organizationID,
    name: organizationID,
    domain: `${organizationID}.com`,
    industry: '',
    location: '',
    about: '',
    employeeCount: 0,
    tags: [],
    organizationScore,
    scoreBand: 'Good',
    keyFactors: [],
    contactCount: 0,
    contactGrowthPercent: 0,
    weeklyActivityCounts: [],
    firstSeenAt: daysAgo(100),
    isSaved: false,
    isInCRM: false,
    crmOwnerName: null
  };
}

function buildContact(contactID: string, organizationID: string, leadScore: number): Contact {
  return {
    contactID,
    organizationID,
    organizationName: organizationID,
    name: contactID,
    title: '',
    email: '',
    location: '',
    linkedinURL: '',
    leadScore,
    scoreBand: 'Good',
    tags: [],
    keyFactors: [],
    relationshipNote: null,
    joinedOrganizationAt: null,
    lastActiveAt: daysAgo(1),
    activityCount: 0
  };
}

function buildEvent(
  eventID: string,
  organizationID: string,
  momentSlug: OrganizationEvent['momentSlug'],
  ageInDays: number
): OrganizationEvent {
  return {
    eventID,
    organizationID,
    momentSlug,
    occurredAt: daysAgo(ageInDays),
    summary: `${momentSlug} at ${organizationID}`,
    sourceLabel: '',
    sourceURL: ''
  };
}

const settings = buildTestSettings({
  targetAccountCount: 40,
  moments: { ...everyMomentFollowed, 'posted-about-problem': false }
});

const organizations = [
  buildOrganization('alpha', 50),
  buildOrganization('bravo', 90),
  buildOrganization('charlie', 70)
];

const contacts = [
  buildContact('alpha-lead', 'alpha', 90),
  buildContact('alpha-fan', 'alpha', 20),
  buildContact('bravo-lead', 'bravo', 60),
  buildContact('charlie-lead', 'charlie', 60)
];

function buildToday(events: OrganizationEvent[], eventContactIDs: Record<string, string> = {}) {
  return buildTodayList({ organizations, contacts, events, eventContactIDs, settings, now });
}

describe('buildTodayList', () => {
  it('puts recent funding and job changes first, then orders by organization score', () => {
    const today = buildToday([
      buildEvent('bravo-hiring', 'bravo', 'hiring', 1),
      buildEvent('alpha-funding', 'alpha', 'raised-money', 1),
      buildEvent('charlie-funding-old', 'charlie', 'raised-money', 5)
    ]);

    expect(today.items.map((item) => item.organization.organizationID)).toEqual([
      'alpha',
      'bravo',
      'charlie'
    ]);
    expect(today.items.map((item) => item.priority)).toEqual([
      'call-today',
      'worth-a-look',
      'worth-a-look'
    ]);
  });

  it('shows one item per organization, using its newest event as the reason', () => {
    const today = buildToday([
      buildEvent('alpha-hiring', 'alpha', 'hiring', 4),
      buildEvent('alpha-funding', 'alpha', 'raised-money', 2)
    ]);

    expect(today.items).toHaveLength(1);
    expect(today.items[0]?.reason).toBe('raised-money at alpha');
  });

  it('ignores events older than a week and moments no signal feeds', () => {
    const today = buildToday([
      buildEvent('alpha-old', 'alpha', 'raised-money', 8),
      buildEvent('bravo-post', 'bravo', 'posted-about-problem', 1)
    ]);

    expect(today.items).toEqual([]);
    expect(today.quietOrganizationCount).toBe(40);
  });

  it("shows the event's own contact, or the top lead score at the organization", () => {
    const events = [buildEvent('alpha-job', 'alpha', 'fan-changed-jobs', 1)];

    expect(buildToday(events, { 'alpha-job': 'alpha-fan' }).items[0]?.contact?.contactID).toBe(
      'alpha-fan'
    );
    expect(buildToday(events).items[0]?.contact?.contactID).toBe('alpha-lead');
  });

  it('still lists a company that has no contacts yet, without a contact', () => {
    const today = buildTodayList({
      organizations: [buildOrganization('delta', 40)],
      contacts,
      events: [buildEvent('delta-funding', 'delta', 'raised-money', 1)],
      eventContactIDs: {},
      settings,
      now
    });

    expect(today.items.map((item) => item.organization.organizationID)).toEqual(['delta']);
    expect(today.items[0]?.contact).toBeNull();
  });

  it('reports no reached or replied counts until outreach data exists', () => {
    const today = buildToday([]);

    expect(today.userFirstName).toBe('Camille');
    expect(today.week).toEqual({ worthHelloCount: 0, reachedCount: 0, repliedCount: 0 });
  });
});

describe('readAlerts', () => {
  it('keeps the alert choices that were saved', () => {
    const alerts = {
      isEnabled: true,
      slackChannel: 'C0SALES',
      slackChannelLabel: '#sales',
      timeZone: 'America/New_York'
    };
    expect(readAlerts(alerts)).toEqual(alerts);
  });

  it('starts off with nowhere to go when nothing was saved', () => {
    expect(readAlerts({})).toEqual({
      isEnabled: false,
      slackChannel: '',
      slackChannelLabel: '',
      timeZone: ''
    });
  });
});
