import type { Contact, MomentSlug, Organization, OrganizationEvent } from '../../../../types';
import { buildContact, buildOrganization, createDateDaysAgo, createSlug } from './builders';
import type { FeaturedSeed } from './featured';
import { featuredSeeds } from './featured';
import { eventSummaries, sourceLabels } from './moments';
import { locations, organizationPrefixes, organizationSuffixes } from './names';
import { createRandom, pickInteger, pickOne } from './random';

const industries = [
  'Data analytics',
  'Developer tools',
  'Fintech',
  'Healthcare software',
  'HR software',
  'Logistics',
  'Marketing software',
  'Security',
  'E-commerce',
  'Cloud infrastructure'
];

export type SeedData = {
  organizations: Organization[];
  contacts: Contact[];
  events: OrganizationEvent[];
};

const generatedOrganizationCount = 116;
const momentSlugs = Object.keys(eventSummaries) as MomentSlug[];

function buildEvent(
  organization: Organization,
  momentSlug: MomentSlug,
  summary: string,
  daysAgo: number
): OrganizationEvent {
  return {
    eventID: `${organization.organizationID}-${momentSlug}-${daysAgo}`,
    organizationID: organization.organizationID,
    momentSlug,
    occurredAt: createDateDaysAgo(daysAgo),
    summary,
    sourceLabel: sourceLabels[momentSlug],
    sourceURL: `https://www.linkedin.com/company/${organization.organizationID}`
  };
}

function addFeatured(random: () => number, seed: FeaturedSeed, data: SeedData): void {
  const organization = buildOrganization(random, {
    ...seed,
    score: 92 - data.organizations.length * 4
  });
  const isJobChange = seed.momentSlug === 'fan-changed-jobs';
  data.organizations.push(organization);
  data.contacts.push(
    buildContact(random, organization, {
      name: seed.contactName,
      title: seed.contactTitle,
      relationshipNote: seed.relationshipNote,
      joinedDaysAgo: isJobChange === true ? seed.daysAgo : null
    })
  );
  data.events.push(buildEvent(organization, seed.momentSlug, seed.whyNow, seed.daysAgo));
  for (const other of seed.otherEvents) {
    data.events.push(buildEvent(organization, other.momentSlug, other.summary, other.daysAgo));
  }
}

function addGenerated(random: () => number, index: number, data: SeedData): void {
  const prefix = organizationPrefixes[index % organizationPrefixes.length] as string;
  const suffix = organizationSuffixes[Math.floor(index / organizationPrefixes.length)] as string;
  const name = `${prefix} ${suffix}`;
  const organization = buildOrganization(random, {
    name,
    domain: `${createSlug(name)}.com`,
    industry: pickOne(random, industries),
    location: pickOne(random, locations),
    employeeCount: pickInteger(random, 20, 2400),
    score: pickInteger(random, 8, 78)
  });
  data.organizations.push(organization);
  if (random() > 0.72) {
    const momentSlug = pickOne(random, momentSlugs);
    const summary = pickOne(random, eventSummaries[momentSlug]);
    data.events.push(buildEvent(organization, momentSlug, summary, pickInteger(random, 9, 70)));
  }
}

function fillContacts(random: () => number, data: SeedData): void {
  for (const organization of data.organizations) {
    const existingCount = data.contacts.filter(
      (contact) => contact.organizationID === organization.organizationID
    ).length;
    const targetCount = pickInteger(random, 2, 6);
    for (let index = existingCount; index < targetCount; index += 1) {
      data.contacts.push(buildContact(random, organization, {}));
    }
    organization.contactCount = Math.max(existingCount, targetCount);
  }
}

export function createSeedData(): SeedData {
  const random = createRandom(20261117);
  const data: SeedData = { organizations: [], contacts: [], events: [] };
  for (const seed of featuredSeeds) addFeatured(random, seed, data);
  for (let index = 0; index < generatedOrganizationCount; index += 1) {
    addGenerated(random, index, data);
  }
  fillContacts(random, data);
  return data;
}
