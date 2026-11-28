import { chooseScoreBand, describeScoreFactor } from '../../../../lib/scoreBands';
import type { Contact, Organization } from '../../../../types';
import { firstNames, jobTitles, lastNames } from './names';
import { pickInteger, pickOne } from './random';

const millisecondsPerDay = 86_400_000;

export function createDateDaysAgo(dayCount: number): string {
  return new Date(Date.now() - dayCount * millisecondsPerDay).toISOString();
}

export function createSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

type OrganizationInput = {
  name: string;
  domain: string;
  industry: string;
  location: string;
  employeeCount: number;
  score: number;
};

function pickDemoKeyFactors(score: number): string[] {
  const factorSlugs =
    score >= 70
      ? ['raised-money', 'hiring', 'contact-growth']
      : score >= 40
        ? ['new-contacts', 'fit:in-crm']
        : [];
  return factorSlugs.map(describeScoreFactor);
}

export function buildOrganization(random: () => number, input: OrganizationInput): Organization {
  const weeklyActivityCounts = Array.from({ length: 12 }, () =>
    pickInteger(random, 0, Math.ceil(input.score / 8))
  );
  return {
    organizationID: createSlug(input.name),
    name: input.name,
    domain: input.domain,
    industry: input.industry,
    location: input.location,
    about: `${input.name} is a ${input.industry.toLowerCase()} company based in ${input.location}.`,
    employeeCount: input.employeeCount,
    tags: input.score >= 60 ? ['Target account'] : [],
    organizationScore: input.score,
    scoreBand: chooseScoreBand(input.score),
    keyFactors: pickDemoKeyFactors(input.score),
    contactCount: 0,
    contactGrowthPercent: pickInteger(random, 0, 12) * 25,
    weeklyActivityCounts,
    firstSeenAt: createDateDaysAgo(pickInteger(random, 2, 300)),
    isSaved: false,
    isInCRM: false,
    crmOwnerName: null
  };
}

type ContactInput = {
  name?: string;
  title?: string;
  relationshipNote?: string | null;
  joinedDaysAgo?: number | null;
};

export function buildContact(
  random: () => number,
  organization: Organization,
  input: ContactInput
): Contact {
  const name =
    input.name !== undefined
      ? input.name
      : `${pickOne(random, firstNames)} ${pickOne(random, lastNames)}`;
  const leadScore = Math.min(
    100,
    Math.max(5, organization.organizationScore + pickInteger(random, -25, 15))
  );
  const activityCount = pickInteger(random, 1, 60);
  return {
    contactID: `${organization.organizationID}-${createSlug(name)}`,
    organizationID: organization.organizationID,
    organizationName: organization.name,
    name,
    title: input.title !== undefined ? input.title : pickOne(random, jobTitles),
    email: `${createSlug(name).replace(/-/g, '.')}@${organization.domain}`,
    location: organization.location,
    linkedinURL: `https://www.linkedin.com/in/${createSlug(name)}`,
    leadScore,
    scoreBand: chooseScoreBand(leadScore),
    tags:
      input.relationshipNote !== undefined && input.relationshipNote !== null
        ? ['Past customer']
        : [],
    keyFactors: [
      'Has a work email',
      `${activityCount} things done in the last 90 days`,
      'Fits who you sell to'
    ],
    relationshipNote: input.relationshipNote !== undefined ? input.relationshipNote : null,
    joinedOrganizationAt:
      input.joinedDaysAgo === undefined || input.joinedDaysAgo === null
        ? null
        : createDateDaysAgo(input.joinedDaysAgo),
    lastActiveAt: createDateDaysAgo(pickInteger(random, 0, 80)),
    activityCount
  };
}
