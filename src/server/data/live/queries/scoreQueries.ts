import 'server-only';
import type {
  FitRule,
  MomentSlug,
  OrganizationScoreSettings,
  RankNames,
  ScoreFactor
} from '../../../../types';
import {
  computedColumns,
  eventColumns,
  feedbackColumns,
  organizationColumns,
  tables
} from './columns';
import {
  buildFactorArray,
  buildMomentCountColumn,
  buildRankTables,
  listScoredMoments
} from './rankQueries';
import { quoteList, quoteText, quoteTimestamp, subtractDays } from './sql';

const fitTextColumns = {
  industry: organizationColumns.industry,
  location: organizationColumns.location
} as const;

function buildEventCounts(scoredMoments: MomentSlug[], since: Date): string {
  const counts = scoredMoments.map(
    (momentSlug) =>
      `COUNTIF(${eventColumns.momentSlug} = ${quoteText(momentSlug)}) AS ${buildMomentCountColumn(momentSlug)}`
  );
  return `score_event_counts AS (
  SELECT ${eventColumns.organizationID} AS organization_id${counts.map((count) => `,\n    ${count}`).join('')}
  FROM ${tables.events}
  WHERE ${eventColumns.occurredAt} >= ${quoteTimestamp(since)}
  GROUP BY ${eventColumns.organizationID}
)`;
}

function buildLatestEvents(): string {
  return `score_latest_events AS (
  SELECT ${eventColumns.organizationID} AS organization_id,
    MAX(${eventColumns.emittedAt}) AS ${computedColumns.latestEventAddedAt}
  FROM ${tables.events}
  GROUP BY ${eventColumns.organizationID}
)`;
}

function buildHoldsImportedScore(): string {
  const importedAt = `organizations.${organizationColumns.scoreImportedAt}`;
  return [
    `NULLIF(organizations.${organizationColumns.score}, 0) IS NOT NULL`,
    `${importedAt} IS NOT NULL`,
    `COALESCE(latest_events.${computedColumns.latestEventAddedAt} < ${importedAt}, TRUE)`,
    `COALESCE(feedback.${feedbackColumns.answeredAt} < ${importedAt}, TRUE)`
  ].join('\n      AND ');
}

function buildFitCondition(rule: FitRule): string {
  if (rule.field === 'isInCRM') return `organizations.${organizationColumns.isInCRM} = TRUE`;
  if (rule.field === 'employeeCount') {
    const employeeCount = `organizations.${organizationColumns.employeeCount}`;
    const bounds = [
      rule.minimum === null ? null : `${employeeCount} >= ${rule.minimum}`,
      rule.maximum === null ? null : `${employeeCount} <= ${rule.maximum}`
    ].filter((bound): bound is string => bound !== null);
    return bounds.length === 0 ? `${employeeCount} IS NOT NULL` : bounds.join(' AND ');
  }
  const loweredValues = rule.values.map((value) => value.trim().toLowerCase());
  return `LOWER(COALESCE(organizations.${fitTextColumns[rule.field]}, '')) IN (${quoteList(loweredValues)})`;
}

function buildBehaviorFactors(
  settings: OrganizationScoreSettings,
  scoredMoments: MomentSlug[]
): ScoreFactor[] {
  const weight = `${settings.behaviorWeightPercent} / 100`;
  const momentFactors = scoredMoments.map((momentSlug) => ({
    slug: momentSlug,
    pointsSQL: `${settings.momentPoints[momentSlug]} * ${weight} * COALESCE(event_counts.${buildMomentCountColumn(momentSlug)}, 0)`
  }));
  const { thresholdPercent, points } = settings.contactGrowth;
  return [
    ...momentFactors,
    {
      slug: 'new-contacts',
      pointsSQL: `${settings.newContactPoints} * ${weight} * organizations.${computedColumns.newContactCount}`
    },
    {
      slug: 'contact-growth',
      pointsSQL: `IF(organizations.${computedColumns.contactGrowthPercent} >= ${thresholdPercent}, ${points} * ${weight}, 0)`
    }
  ];
}

function buildFitFactors(settings: OrganizationScoreSettings): ScoreFactor[] {
  const weight = `${100 - settings.behaviorWeightPercent} / 100`;
  return settings.fitRules.map((rule) => ({
    slug: `fit:${rule.ruleID}`,
    pointsSQL: `IF(${buildFitCondition(rule)}, ${rule.points} * ${weight}, 0)`
  }));
}

function buildFeedback(since: Date): string {
  const { organizationID, isUseful, answeredAt } = feedbackColumns;
  return `ranked_feedback AS (
  SELECT ${organizationID} AS organization_id, ${isUseful}, ${answeredAt},
    ROW_NUMBER() OVER (PARTITION BY ${organizationID} ORDER BY ${answeredAt} DESC) AS answer_rank
  FROM ${tables.feedback}
),
score_feedback AS (
  SELECT organization_id, ${answeredAt},
    ${isUseful} = FALSE AND ${answeredAt} >= ${quoteTimestamp(since)} AS ${computedColumns.isRecentlyNotUseful}
  FROM ranked_feedback
  WHERE answer_rank = 1
)`;
}

function buildFeedbackFactor(settings: OrganizationScoreSettings): ScoreFactor {
  return {
    slug: 'not-useful',
    pointsSQL: `IF(COALESCE(feedback.${computedColumns.isRecentlyNotUseful}, FALSE), ${settings.notUseful.points}, 0)`
  };
}

function buildScoreFactors(factors: ScoreFactor[]): string {
  return `score_factors AS (
  SELECT organizations.${organizationColumns.id} AS organization_id,
    NULLIF(organizations.${organizationColumns.score}, 0) AS ${computedColumns.importedScore},
    ${buildHoldsImportedScore()} AS ${computedColumns.holdsImportedScore},
    organizations.${organizationColumns.scoreImportedAt} IS NULL AS ${computedColumns.isImportTimeMissing},
    ${buildFactorArray(factors)} AS factors
  FROM organizations_with_stats AS organizations
  LEFT JOIN score_event_counts AS event_counts
    ON event_counts.organization_id = organizations.${organizationColumns.id}
  LEFT JOIN score_feedback AS feedback
    ON feedback.organization_id = organizations.${organizationColumns.id}
  LEFT JOIN score_latest_events AS latest_events
    ON latest_events.organization_id = organizations.${organizationColumns.id}
)`;
}

const organizationRankNames: RankNames = {
  factorsTable: 'score_factors',
  totalsTable: 'score_totals',
  scoresTable: 'organization_scores',
  idColumn: 'organization_id',
  pointsColumn: computedColumns.scorePoints,
  rankedColumn: computedColumns.rankedScore,
  factorSlugsColumn: computedColumns.scoreFactorSlugs
};

export function buildOrganizationScoreTables(
  settings: OrganizationScoreSettings,
  moments: Record<MomentSlug, boolean>,
  now: Date
): string {
  const scoredMoments = listScoredMoments(settings.momentPoints, moments);
  const factors = [
    ...buildBehaviorFactors(settings, scoredMoments),
    ...buildFitFactors(settings),
    buildFeedbackFactor(settings)
  ];
  return [
    buildEventCounts(scoredMoments, subtractDays(now, settings.windowDays)),
    buildFeedback(subtractDays(now, settings.notUseful.days)),
    buildLatestEvents(),
    buildScoreFactors(factors),
    buildRankTables(organizationRankNames)
  ].join(',\n');
}
