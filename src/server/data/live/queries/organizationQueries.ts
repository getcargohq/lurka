import 'server-only';
import { fastestGrowingThreshold } from '../../../../lib/tables';
import type {
  OrganizationListQuery,
  OrganizationSortKey,
  ScoreBand,
  ScoreInputs,
  ScoreRanges
} from '../../../../types';
import type { RecentSaves } from '../../client.types';
import { buildScoredOrganizations } from '../scores/scoredOrganizations';
import { computedColumns, organizationColumns, tables } from './columns';
import {
  buildPaging,
  buildSearchCondition,
  joinConditions,
  quoteList,
  quoteText,
  quoteTimestamp,
  subtractDays
} from './sql';

const newOrganizationDayLimit = 30;

const organizationSortColumns: Record<OrganizationSortKey, string> = {
  organizationScore: computedColumns.rankedScore,
  name: `LOWER(${organizationColumns.name})`,
  contactCount: computedColumns.contactCount,
  contactGrowthPercent: computedColumns.contactGrowthPercent,
  employeeCount: organizationColumns.employeeCount
};

function buildScoreBandRanges(
  ranges: ScoreRanges
): Record<ScoreBand, [number | null, number | null]> {
  return {
    Excellent: [ranges.excellent, null],
    Good: [ranges.good, ranges.excellent],
    Fair: [ranges.fair, ranges.good],
    'Not a fit': [null, ranges.fair]
  };
}

function buildScoreBandCondition(scoreBand: ScoreBand | 'any', ranges: ScoreRanges): string | null {
  if (scoreBand === 'any') return null;
  const score = `COALESCE(${computedColumns.rankedScore}, 0)`;
  const [floor, ceiling] = buildScoreBandRanges(ranges)[scoreBand];
  const bounds = [
    floor === null ? null : `${score} >= ${floor}`,
    ceiling === null ? null : `${score} < ${ceiling}`
  ].filter((bound): bound is string => bound !== null);
  return `(${bounds.join(' AND ')})`;
}

export const noRecentSaves: RecentSaves = { savedOrganizationIDs: [], unsavedOrganizationIDs: [] };

function buildSavedCondition(recentSaves: RecentSaves): string {
  const { savedOrganizationIDs, unsavedOrganizationIDs } = recentSaves;
  const storedSaved = `${organizationColumns.isSaved} = TRUE`;
  const saved =
    savedOrganizationIDs.length === 0
      ? storedSaved
      : `(${storedSaved} OR ${organizationColumns.id} IN (${quoteList(savedOrganizationIDs)}))`;
  if (unsavedOrganizationIDs.length === 0) return saved;
  return `${saved} AND ${organizationColumns.id} NOT IN (${quoteList(unsavedOrganizationIDs)})`;
}

function buildOrganizationViewCondition(
  query: OrganizationListQuery,
  recentSaves: RecentSaves,
  now: Date
): string | null {
  if (query.view === 'saved') return buildSavedCondition(recentSaves);
  if (query.view === 'fastest-growing') {
    return `${computedColumns.contactGrowthPercent} >= ${fastestGrowingThreshold}`;
  }
  if (query.view === 'new') {
    return `${organizationColumns.firstSeenAt} >= ${quoteTimestamp(subtractDays(now, newOrganizationDayLimit))}`;
  }
  return null;
}

export function buildIndustriesQuery(): string {
  const industry = organizationColumns.industry;
  return `SELECT DISTINCT ${industry} FROM ${tables.organizations} WHERE TRIM(COALESCE(${industry}, '')) != ''`;
}

export function buildOrganizationListQuery(
  query: OrganizationListQuery,
  recentSaves: RecentSaves,
  scoreInputs: ScoreInputs,
  now: Date
): string {
  const conditions = joinConditions([
    buildSearchCondition(query.search, [organizationColumns.name, organizationColumns.website]),
    buildScoreBandCondition(query.scoreBand, scoreInputs.scoreSettings.ranges),
    query.industry !== '' ? `${organizationColumns.industry} = ${quoteText(query.industry)}` : null,
    buildOrganizationViewCondition(query, recentSaves, now)
  ]);
  const sortColumn = organizationSortColumns[query.sortBy];
  const direction = query.sortDirection === 'ascending' ? 'ASC' : 'DESC';
  return `${buildScoredOrganizations(scoreInputs, now)}
SELECT *, COUNT(*) OVER () AS ${computedColumns.totalCount}
FROM scored_organizations
${conditions}
ORDER BY ${sortColumn} IS NULL, ${sortColumn} ${direction}, ${organizationColumns.id}
${buildPaging(query.limit, query.offset)}`;
}

export function buildOrganizationQuery(
  organizationID: string,
  scoreInputs: ScoreInputs,
  now: Date
): string {
  return `${buildScoredOrganizations(scoreInputs, now)}
SELECT * FROM scored_organizations
WHERE ${organizationColumns.id} = ${quoteText(organizationID)}
LIMIT 1`;
}

export function buildOrganizationsByIDQuery(
  organizationIDs: string[],
  scoreInputs: ScoreInputs,
  now: Date
): string {
  return `${buildScoredOrganizations(scoreInputs, now)}
SELECT * FROM scored_organizations
WHERE ${organizationColumns.id} IN (${quoteList(organizationIDs)})`;
}
