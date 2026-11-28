import 'server-only';
import type { ScoreInputs } from '../../../../types';
import { buildOrganizationsWithStats } from '../organizationStats';
import { computedColumns, organizationColumns } from '../queries/columns';
import { buildOrganizationScoreTables } from '../queries/scoreQueries';

export function buildScoredOrganizations(
  { scoreSettings, moments }: ScoreInputs,
  now: Date
): string {
  return `${buildOrganizationsWithStats(now)},
${buildOrganizationScoreTables(scoreSettings, moments, now)},
scored_organizations AS (
  SELECT organizations.*,
    organization_scores.${computedColumns.scorePoints},
    organization_scores.${computedColumns.rankedScore},
    organization_scores.${computedColumns.scoreFactorSlugs}
  FROM organizations_with_stats AS organizations
  LEFT JOIN organization_scores
    ON organization_scores.organization_id = organizations.${organizationColumns.id}
)`;
}
