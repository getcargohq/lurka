import 'server-only';
import type { MomentSlug, RankNames, ScoreFactor } from '../../../../types';
import { computedColumns } from './columns';
import { quoteText } from './sql';

const maximumFactorCount = 3;

export function buildMomentCountColumn(momentSlug: MomentSlug): string {
  return `${momentSlug.replace(/-/g, '_')}_count`;
}

export function listScoredMoments(
  momentPoints: Record<MomentSlug, number>,
  moments: Record<MomentSlug, boolean>
): MomentSlug[] {
  const momentSlugs = Object.keys(momentPoints) as MomentSlug[];
  return momentSlugs.filter(
    (momentSlug) => moments[momentSlug] === true && momentPoints[momentSlug] !== 0
  );
}

export function buildFactorArray(factors: ScoreFactor[]): string {
  const structs = factors.map(
    (factor) =>
      `STRUCT(${quoteText(factor.slug)} AS slug, CAST(${factor.pointsSQL} AS FLOAT64) AS points)`
  );
  return `[\n      ${structs.join(',\n      ')}\n    ]`;
}

function buildTotals(names: RankNames): string {
  return `${names.totalsTable} AS (
  SELECT ${names.idColumn}, ${computedColumns.importedScore}, ${computedColumns.holdsImportedScore},
    ${computedColumns.isImportTimeMissing}, factors,
    (SELECT COALESCE(SUM(factor.points), 0) FROM UNNEST(factors) AS factor) AS ${names.pointsColumn}
  FROM ${names.factorsTable}
)`;
}

function buildRankedScore(points: string): string {
  const ranked = `PARTITION BY ${points} > 0 ORDER BY ${points}`;
  const lowerCount = `RANK() OVER (${ranked}) - 1`;
  const atOrBelowCount = `CUME_DIST() OVER (${ranked}) * COUNT(*) OVER (PARTITION BY ${points} > 0)`;
  const midRank = `(${lowerCount} + ${atOrBelowCount} + 1) / (2 * COUNT(*) OVER (PARTITION BY ${points} > 0))`;
  const importedScore = `CAST(ROUND(${computedColumns.importedScore}) AS INT64)`;
  return `IF(${computedColumns.holdsImportedScore}, ${importedScore}, IF(${points} > 0, CAST(ROUND(100 * ${midRank}) AS INT64), IF(${computedColumns.isImportTimeMissing}, ${importedScore}, NULL)))`;
}

function buildScores(names: RankNames): string {
  const points = names.pointsColumn;
  return `${names.scoresTable} AS (
  SELECT ${names.idColumn}, ${points},
    ${buildRankedScore(points)} AS ${names.rankedColumn},
    ARRAY(
      SELECT factor.slug FROM UNNEST(factors) AS factor
      WHERE factor.points > 0
      ORDER BY factor.points DESC, factor.slug
      LIMIT ${maximumFactorCount}
    ) AS ${names.factorSlugsColumn}
  FROM ${names.totalsTable}
)`;
}

export function buildRankTables(names: RankNames): string {
  return `${buildTotals(names)},\n${buildScores(names)}`;
}
