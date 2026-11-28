import { describe, expect, it } from 'vitest';
import {
  buildWeeklyActivityCounts,
  extractDomain,
  mapContactRow,
  mapEventRow,
  mapOrganizationRow
} from './mappers';

const organizationRow = {
  id: 'org-1',
  name: 'Northwind Analytics',
  website: 'https://www.northwind.io/about',
  industry: 'Software',
  description: 'Analytics for retail.',
  number_of_employees: '240',
  location: 'Paris',
  tags: '["Customer","Target account"]',
  score_points: 4.8,
  ranked_score: 100,
  score_factor_slugs: ['fit:industry', 'fit:in-crm', 'fit:size'],
  first_seen_at: { value: '2026-11-01T00:00:00.000Z' },
  is_saved: true,
  is_in_crm: false,
  crm_owner_name: 'Camille Martin',
  contact_count: 12,
  contact_growth_percent: 150
};

describe('mapOrganizationRow', () => {
  it('reads Cargo storage values into an organization', () => {
    const organization = mapOrganizationRow(organizationRow);

    expect(organization.organizationID).toBe('org-1');
    expect(organization.domain).toBe('northwind.io');
    expect(organization.employeeCount).toBe(240);
    expect(organization.tags).toEqual(['Customer', 'Target account']);
    expect(organization.scoreBand).toBe('Excellent');
    expect(organization.firstSeenAt).toBe('2026-11-01T00:00:00.000Z');
    expect(organization.contactGrowthPercent).toBe(150);
    expect(organization.isSaved).toBe(true);
  });

  it('hides the CRM owner when the organization is not in the CRM', () => {
    expect(mapOrganizationRow(organizationRow).crmOwnerName).toBeNull();
    const inCRM = mapOrganizationRow({ ...organizationRow, is_in_crm: true });
    expect(inCRM.crmOwnerName).toBe('Camille Martin');
  });

  it('names the CRM owner from the synced owner ID', () => {
    const inCRM = { ...organizationRow, is_in_crm: true, crm_owner_id: '104' };

    expect(
      mapOrganizationRow(inCRM, { ownerNames: new Map([['104', 'Ana Ruiz']]) }).crmOwnerName
    ).toBe('Ana Ruiz');
    expect(mapOrganizationRow(inCRM, { ownerNames: new Map() }).crmOwnerName).toBe(
      'Camille Martin'
    );
  });

  it('chooses the band from the ranked score and the stored ranges', () => {
    const scoreRanges = { excellent: 90, good: 70, fair: 40 };
    const tied = mapOrganizationRow({ ...organizationRow, ranked_score: 51 }, { scoreRanges });
    const strictRanges = { excellent: 95, good: 50, fair: 20 };

    expect(tied.organizationScore).toBe(51);
    expect(tied.scoreBand).toBe('Fair');
    expect(
      mapOrganizationRow({ ...organizationRow, ranked_score: 51 }, { scoreRanges: strictRanges })
        .scoreBand
    ).toBe('Good');
  });

  it('shows an unscored company as Not a fit, as the live query leaves its rank undefined', () => {
    const unscored = mapOrganizationRow({
      ...organizationRow,
      score_points: 0,
      ranked_score: undefined,
      score_factor_slugs: []
    });

    expect(unscored.organizationScore).toBe(0);
    expect(unscored.scoreBand).toBe('Not a fit');
    expect(unscored.keyFactors).toEqual([]);
  });

  it('explains the score with readable factor names, naming shared rule labels once', () => {
    expect(mapOrganizationRow(organizationRow).keyFactors).toEqual([
      'Fits your rules',
      'In your CRM'
    ]);
    expect(
      mapOrganizationRow({
        ...organizationRow,
        score_factor_slugs: ['raised-money', 'contact-growth', 'fit:in-crm']
      }).keyFactors
    ).toEqual(['Company raised money', 'Contact growth', 'In your CRM']);
  });

  it('falls back to safe values when columns are missing', () => {
    const organization = mapOrganizationRow({ id: 'org-2' });

    expect(organization.tags).toEqual([]);
    expect(organization.organizationScore).toBe(0);
    expect(organization.scoreBand).toBe('Not a fit');
    expect(organization.weeklyActivityCounts).toHaveLength(12);
  });
});

describe('mapContactRow', () => {
  it('reads the contact and its computed organization name', () => {
    const contact = mapContactRow({
      id: 'contact-1',
      account_id: 'org-1',
      name: 'Jane Doe',
      title: 'VP Sales',
      lead_ranked_score: 64,
      lead_factor_slugs: ['fan-changed-jobs', 'title:sales-leaders', 'organization-score'],
      joined_organization_at: null,
      organization_name: 'Northwind Analytics',
      activity_count: 3
    });

    expect(contact.organizationID).toBe('org-1');
    expect(contact.organizationName).toBe('Northwind Analytics');
    expect(contact.leadScore).toBe(64);
    expect(contact.scoreBand).toBe('Fair');
    expect(contact.keyFactors).toEqual(['Changed jobs', 'Title fits', 'Strong company score']);
    expect(contact.joinedOrganizationAt).toBeNull();
    expect(contact.activityCount).toBe(3);
  });

  it('takes last active from the latest signal about the contact', () => {
    const contact = mapContactRow({
      id: 'contact-1',
      last_activity_at: { value: '2026-11-10T09:00:00.000Z' }
    });

    expect(contact.lastActiveAt).toBe('2026-11-10T09:00:00.000Z');
  });

  it('leaves last active unknown for a contact with no signals', () => {
    const contact = mapContactRow({ id: 'contact-1', last_activity_at: null });

    expect(new Date(contact.lastActiveAt).getTime()).toBe(0);
  });

  it('labels the lead score with the lead ranges and treats a missing rank as unscored', () => {
    const strictRanges = { excellent: 95, good: 60, fair: 30 };

    expect(mapContactRow({ id: 'contact-2', lead_ranked_score: 64 }, strictRanges).scoreBand).toBe(
      'Good'
    );
    const unscored = mapContactRow({
      id: 'contact-3',
      lead_ranked_score: undefined,
      lead_factor_slugs: []
    });
    expect(unscored.leadScore).toBe(0);
    expect(unscored.scoreBand).toBe('Not a fit');
    expect(unscored.keyFactors).toEqual([]);
  });
});

describe('mapEventRow', () => {
  it('keeps events for known moments and drops the rest', () => {
    const base = {
      id: 'event-1',
      organization_id: 'org-1',
      summary: 'Raised a Series B',
      occurred_at: { value: '2026-11-17T09:00:00.000Z' }
    };

    expect(mapEventRow({ ...base, moment_slug: 'raised-money' })?.momentSlug).toBe('raised-money');
    expect(mapEventRow({ ...base, moment_slug: 'unknown-moment' })).toBeNull();
    expect(mapEventRow({ ...base, moment_slug: 'hiring', occurred_at: null })).toBeNull();
  });
});

describe('extractDomain', () => {
  it('strips protocol, www and paths', () => {
    expect(extractDomain('HTTPS://WWW.Example.com/pricing?x=1')).toBe('example.com');
    expect(extractDomain('example.com')).toBe('example.com');
    expect(extractDomain('')).toBe('');
  });
});

describe('buildWeeklyActivityCounts', () => {
  it('places counts so the last entry is this week', () => {
    const counts = buildWeeklyActivityCounts(
      [
        { organization_id: 'org-1', weeks_ago: 0, event_count: 2 },
        { organization_id: 'org-1', weeks_ago: 11, event_count: 1 },
        { organization_id: 'org-1', weeks_ago: 12, event_count: 9 },
        { organization_id: 'org-2', weeks_ago: 0, event_count: 5 }
      ],
      'org-1'
    );

    expect(counts).toHaveLength(12);
    expect(counts[11]).toBe(2);
    expect(counts[0]).toBe(1);
    expect(counts.reduce((total, count) => total + count, 0)).toBe(3);
  });
});
