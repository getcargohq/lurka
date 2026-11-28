import 'server-only';
import type {
  LeadScoreSettings,
  MomentSlug,
  RankNames,
  ScoreFactor,
  TitleRule
} from '../../../../types';
import {
  computedColumns,
  contactColumns,
  eventColumns,
  organizationColumns,
  tables
} from './columns';
import {
  buildFactorArray,
  buildMomentCountColumn,
  buildRankTables,
  listScoredMoments
} from './rankQueries';
import { quoteText, quoteTimestamp, subtractDays } from './sql';

const leadRankNames: RankNames = {
  factorsTable: 'lead_factors',
  totalsTable: 'lead_totals',
  scoresTable: 'lead_scores',
  idColumn: 'contact_id',
  pointsColumn: computedColumns.leadPoints,
  rankedColumn: computedColumns.leadRankedScore,
  factorSlugsColumn: computedColumns.leadFactorSlugs
};

function buildLeadEventCounts(leadMoments: MomentSlug[], since: Date): string {
  const counts = leadMoments.map(
    (momentSlug) =>
      `COUNTIF(${eventColumns.momentSlug} = ${quoteText(momentSlug)}) AS ${buildMomentCountColumn(momentSlug)}`
  );
  return `lead_event_counts AS (
  SELECT ${eventColumns.contactID} AS contact_id${counts.map((count) => `,\n    ${count}`).join('')}
  FROM ${tables.events}
  WHERE ${eventColumns.contactID} IS NOT NULL AND ${eventColumns.occurredAt} >= ${quoteTimestamp(since)}
  GROUP BY ${eventColumns.contactID}
)`;
}

function buildLeadLatestEvents(): string {
  return `lead_latest_events AS (
  SELECT ${eventColumns.contactID} AS contact_id,
    MAX(${eventColumns.emittedAt}) AS ${computedColumns.latestEventAddedAt}
  FROM ${tables.events}
  WHERE ${eventColumns.contactID} IS NOT NULL
  GROUP BY ${eventColumns.contactID}
)`;
}

function buildHoldsImportedLeadScore(): string {
  const importedAt = `contacts.${contactColumns.leadScoreImportedAt}`;
  return [
    `NULLIF(contacts.${contactColumns.leadScore}, 0) IS NOT NULL`,
    `${importedAt} IS NOT NULL`,
    `COALESCE(latest_events.${computedColumns.latestEventAddedAt} < ${importedAt}, TRUE)`
  ].join('\n      AND ');
}

function buildTitleCondition(rule: TitleRule): string {
  const title = `LOWER(COALESCE(contacts.${contactColumns.title}, ''))`;
  const matches = rule.keywords.map(
    (keyword) => `STRPOS(${title}, ${quoteText(keyword.trim().toLowerCase())}) > 0`
  );
  return `(${matches.join(' OR ')})`;
}

function buildLeadFactors(
  settings: LeadScoreSettings,
  leadMoments: MomentSlug[],
  newToCompanySince: Date
): ScoreFactor[] {
  const momentFactors = leadMoments.map((momentSlug) => ({
    slug: momentSlug,
    pointsSQL: `${settings.momentPoints[momentSlug]} * COALESCE(event_counts.${buildMomentCountColumn(momentSlug)}, 0)`
  }));
  const titleFactors = settings.titleRules.map((rule) => ({
    slug: `title:${rule.ruleID}`,
    pointsSQL: `IF(${buildTitleCondition(rule)}, ${rule.points}, 0)`
  }));
  return [
    ...momentFactors,
    {
      slug: 'new-to-company',
      pointsSQL: `IF(contacts.${contactColumns.joinedOrganizationAt} >= ${quoteTimestamp(newToCompanySince)}, ${settings.newToCompanyPoints}, 0)`
    },
    {
      slug: 'organization-score',
      pointsSQL: `${settings.organizationPoints} * COALESCE(organizations.${computedColumns.rankedScore}, 0) / 100`
    },
    ...titleFactors
  ];
}

function buildLeadFactorTable(factors: ScoreFactor[]): string {
  return `lead_factors AS (
  SELECT contacts.${contactColumns.id} AS contact_id,
    NULLIF(contacts.${contactColumns.leadScore}, 0) AS ${computedColumns.importedScore},
    ${buildHoldsImportedLeadScore()} AS ${computedColumns.holdsImportedScore},
    contacts.${contactColumns.leadScoreImportedAt} IS NULL AS ${computedColumns.isImportTimeMissing},
    ${buildFactorArray(factors)} AS factors
  FROM ${tables.contacts} AS contacts
  LEFT JOIN lead_event_counts AS event_counts
    ON event_counts.contact_id = contacts.${contactColumns.id}
  LEFT JOIN scored_organizations AS organizations
    ON organizations.${organizationColumns.id} = contacts.${contactColumns.organizationID}
  LEFT JOIN lead_latest_events AS latest_events
    ON latest_events.contact_id = contacts.${contactColumns.id}
)`;
}

export function buildLeadScoreTables(
  settings: LeadScoreSettings,
  moments: Record<MomentSlug, boolean>,
  now: Date
): string {
  const leadMoments = listScoredMoments(settings.momentPoints, moments);
  const since = subtractDays(now, settings.windowDays);
  return [
    buildLeadEventCounts(leadMoments, since),
    buildLeadLatestEvents(),
    buildLeadFactorTable(buildLeadFactors(settings, leadMoments, since)),
    buildRankTables(leadRankNames)
  ].join(',\n');
}
