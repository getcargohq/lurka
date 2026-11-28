import { formatIndustry } from '../../../lib/industries';
import { moments } from '../../../lib/moments';
import { chooseScoreBand, describeScoreFactor } from '../../../lib/scoreBands';
import type {
  Activity,
  Contact,
  MomentSlug,
  Organization,
  OrganizationEvent,
  ScoreRanges
} from '../../../types';
import type { OwnerNames } from './crm/ownerNames';
import {
  computedColumns,
  contactColumns,
  eventColumns,
  organizationColumns
} from './queries/columns';
import type { Row } from './queries/rows';
import {
  readBoolean,
  readDate,
  readNumber,
  readOptionalText,
  readText,
  readTextList
} from './queries/rows';

const momentSlugs: MomentSlug[] = moments.map((moment) => moment.slug);

const emptyWeeks = 12;

export function extractDomain(website: string): string {
  const [domain] = website
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '')
    .replace(/^www\./, '')
    .split(/[/?#]/);
  return domain !== undefined ? domain : '';
}

export function formatUserName(user: {
  firstName?: string | null;
  lastName?: string | null;
}): string {
  return [user.firstName, user.lastName].filter(Boolean).join(' ');
}

type OrganizationRowContext = {
  weeklyActivityCounts?: number[];
  ownerNames?: OwnerNames;
  scoreRanges?: ScoreRanges;
};

function describeScoreFactors(slugs: string[]): string[] {
  return [...new Set(slugs.map(describeScoreFactor))];
}

function readCrmOwnerName(row: Row, ownerNames?: OwnerNames): string | null {
  const ownerID = readOptionalText(row, organizationColumns.crmOwnerID);
  const syncedName =
    ownerID !== null && ownerNames !== undefined ? ownerNames.get(ownerID) : undefined;
  return syncedName !== undefined
    ? syncedName
    : readOptionalText(row, organizationColumns.crmOwnerName);
}

export function mapOrganizationRow(
  row: Row,
  { weeklyActivityCounts, ownerNames, scoreRanges }: OrganizationRowContext = {}
): Organization {
  const organizationScore = readNumber(row, computedColumns.rankedScore);
  const isInCRM = readBoolean(row, organizationColumns.isInCRM);
  const firstSeenAt = readDate(row, organizationColumns.firstSeenAt);
  return {
    organizationID: readText(row, organizationColumns.id),
    name: readText(row, organizationColumns.name),
    domain: extractDomain(readText(row, organizationColumns.website)),
    industry: formatIndustry(readText(row, organizationColumns.industry)),
    location: readText(row, organizationColumns.location),
    about: readText(row, organizationColumns.about),
    employeeCount: readNumber(row, organizationColumns.employeeCount),
    tags: readTextList(row, organizationColumns.tags),
    organizationScore,
    scoreBand: chooseScoreBand(organizationScore, scoreRanges),
    keyFactors: describeScoreFactors(readTextList(row, computedColumns.scoreFactorSlugs)),
    contactCount: readNumber(row, computedColumns.contactCount),
    contactGrowthPercent: readNumber(row, computedColumns.contactGrowthPercent),
    weeklyActivityCounts:
      weeklyActivityCounts !== undefined
        ? weeklyActivityCounts
        : Array.from({ length: emptyWeeks }, () => 0),
    firstSeenAt: firstSeenAt !== null ? firstSeenAt : new Date(0).toISOString(),
    isSaved: readBoolean(row, organizationColumns.isSaved),
    isInCRM,
    crmOwnerName: isInCRM === true ? readCrmOwnerName(row, ownerNames) : null
  };
}

export function mapContactRow(row: Row, scoreRanges?: ScoreRanges): Contact {
  const leadScore = readNumber(row, computedColumns.leadRankedScore);
  const lastActivityAt = readDate(row, computedColumns.lastActivityAt);
  const lastActiveAt = readDate(row, contactColumns.lastActiveAt);
  return {
    contactID: readText(row, contactColumns.id),
    organizationID: readText(row, contactColumns.organizationID),
    organizationName: readText(row, computedColumns.organizationName),
    name: readText(row, contactColumns.name),
    title: readText(row, contactColumns.title),
    email: readText(row, contactColumns.email),
    location: readText(row, contactColumns.location),
    linkedinURL: readText(row, contactColumns.linkedinURL),
    leadScore,
    scoreBand: chooseScoreBand(leadScore, scoreRanges),
    tags: readTextList(row, contactColumns.tags),
    keyFactors: describeScoreFactors(readTextList(row, computedColumns.leadFactorSlugs)),
    relationshipNote: readOptionalText(row, contactColumns.relationshipNote),
    joinedOrganizationAt: readDate(row, contactColumns.joinedOrganizationAt),
    lastActiveAt:
      lastActivityAt !== null
        ? lastActivityAt
        : lastActiveAt !== null
          ? lastActiveAt
          : new Date(0).toISOString(),
    activityCount: readNumber(row, computedColumns.activityCount)
  };
}

export function mapEventRow(row: Row): OrganizationEvent | null {
  const momentSlug = readText(row, eventColumns.momentSlug);
  const occurredAt = readDate(row, eventColumns.occurredAt);
  const knownMoment = momentSlugs.find((candidate) => candidate === momentSlug);
  if (knownMoment === undefined || occurredAt === null) return null;
  return {
    eventID: readText(row, eventColumns.id),
    organizationID: readText(row, eventColumns.organizationID),
    momentSlug: knownMoment,
    occurredAt,
    summary: readText(row, eventColumns.summary),
    sourceLabel: readText(row, eventColumns.sourceLabel),
    sourceURL: readText(row, eventColumns.sourceURL)
  };
}

export function buildWeeklyActivityCounts(rows: Row[], organizationID: string): number[] {
  const counts = Array.from({ length: emptyWeeks }, () => 0);
  for (const row of rows) {
    if (readText(row, eventColumns.organizationID) !== organizationID) continue;
    const weeksAgo = readNumber(row, computedColumns.weeksAgo);
    const index = emptyWeeks - 1 - weeksAgo;
    if (index < 0 || index >= emptyWeeks) continue;
    const count = counts[index];
    counts[index] = (count !== undefined ? count : 0) + readNumber(row, computedColumns.eventCount);
  }
  return counts;
}

export function mapEvents(rows: Row[]): OrganizationEvent[] {
  return rows.map(mapEventRow).filter((event): event is OrganizationEvent => event !== null);
}

export function mapEventContactIDs(rows: Row[]): Record<string, string> {
  return Object.fromEntries(
    rows.map((row) => [readText(row, eventColumns.id), readText(row, eventColumns.contactID)])
  );
}

export function mapActivity(event: OrganizationEvent, contactID: string): Activity {
  const moment = moments.find((candidate) => candidate.slug === event.momentSlug);
  return {
    activityID: event.eventID,
    contactID,
    organizationID: event.organizationID,
    signalLabel: moment !== undefined ? moment.shortLabel : event.sourceLabel,
    summary: event.summary,
    occurredAt: event.occurredAt
  };
}
