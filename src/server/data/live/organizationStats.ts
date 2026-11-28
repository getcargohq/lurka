import 'server-only';
import { computedColumns, contactColumns, organizationColumns, tables } from './queries/columns';
import { quoteTimestamp, subtractDays } from './queries/sql';

const newContactDayLimit = 90;

export function buildOrganizationsWithStats(now: Date): string {
  const newContactSince = quoteTimestamp(subtractDays(now, newContactDayLimit));
  const contactCount = computedColumns.contactCount;
  const newContactCount = computedColumns.newContactCount;
  return `WITH contact_stats AS (
  SELECT ${contactColumns.organizationID} AS organization_id,
    COUNT(*) AS ${contactCount},
    COUNTIF(${contactColumns.joinedOrganizationAt} >= ${newContactSince}) AS ${newContactCount}
  FROM ${tables.contacts}
  GROUP BY ${contactColumns.organizationID}
),
organizations_with_stats AS (
  SELECT organizations.*,
    COALESCE(contact_stats.${contactCount}, 0) AS ${contactCount},
    COALESCE(contact_stats.${newContactCount}, 0) AS ${newContactCount},
    CASE
      WHEN COALESCE(contact_stats.${contactCount}, 0) - COALESCE(contact_stats.${newContactCount}, 0) = 0
        THEN IF(COALESCE(contact_stats.${newContactCount}, 0) > 0, 100, 0)
      ELSE CAST(ROUND(100 * contact_stats.${newContactCount} / (contact_stats.${contactCount} - contact_stats.${newContactCount})) AS INT64)
    END AS ${computedColumns.contactGrowthPercent}
  FROM ${tables.organizations} AS organizations
  LEFT JOIN contact_stats ON contact_stats.organization_id = organizations.${organizationColumns.id}
)`;
}
