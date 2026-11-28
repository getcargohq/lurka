import 'server-only';
import type { ContactListQuery, ContactView, ScoreInputs } from '../../../../types';
import { buildScoredOrganizations } from '../scores/scoredOrganizations';
import {
  computedColumns,
  contactColumns,
  eventColumns,
  organizationColumns,
  tables
} from './columns';
import { buildLeadScoreTables } from './leadScoreQueries';
import {
  buildPaging,
  buildSearchCondition,
  joinConditions,
  quoteList,
  quoteText,
  quoteTimestamp,
  subtractDays
} from './sql';

const activeContactDayLimit = 14;
const inactiveContactDayLimit = 45;

function buildContactViewCondition(view: ContactView, now: Date): string | null {
  const lastActiveAt = `activity.${computedColumns.lastActivityAt}`;
  if (view === 'new-and-active') {
    return `${lastActiveAt} >= ${quoteTimestamp(subtractDays(now, activeContactDayLimit))}`;
  }
  if (view === 'recently-inactive') {
    return `${lastActiveAt} < ${quoteTimestamp(subtractDays(now, inactiveContactDayLimit))}`;
  }
  return null;
}

const leadScoreColumn = `lead_scores.${computedColumns.leadRankedScore}`;

function buildContactSelect(
  shouldCountTotal: boolean,
  scoreInputs: ScoreInputs,
  now: Date
): string {
  const { leadScoreSettings, moments } = scoreInputs;
  const totalCount =
    shouldCountTotal === true ? `,\n  COUNT(*) OVER () AS ${computedColumns.totalCount}` : '';
  return `${buildScoredOrganizations(scoreInputs, now)},
${buildLeadScoreTables(leadScoreSettings, moments, now)}
SELECT contacts.*,
  lead_scores.${computedColumns.leadRankedScore},
  lead_scores.${computedColumns.leadFactorSlugs},
  organizations.${organizationColumns.name} AS ${computedColumns.organizationName},
  COALESCE(activity.${computedColumns.activityCount}, 0) AS ${computedColumns.activityCount},
  activity.${computedColumns.lastActivityAt} AS ${computedColumns.lastActivityAt}${totalCount}
FROM ${tables.contacts} AS contacts
LEFT JOIN ${tables.organizations} AS organizations
  ON organizations.${organizationColumns.id} = contacts.${contactColumns.organizationID}
LEFT JOIN (
  SELECT ${eventColumns.contactID} AS contact_id,
    COUNT(*) AS ${computedColumns.activityCount},
    MAX(${eventColumns.occurredAt}) AS ${computedColumns.lastActivityAt}
  FROM ${tables.events}
  GROUP BY ${eventColumns.contactID}
) AS activity ON activity.contact_id = contacts.${contactColumns.id}
LEFT JOIN lead_scores ON lead_scores.contact_id = contacts.${contactColumns.id}`;
}

export function buildContactListQuery(
  query: ContactListQuery,
  scoreInputs: ScoreInputs,
  now: Date
): string {
  const conditions = joinConditions([
    buildSearchCondition(query.search, [
      `contacts.${contactColumns.name}`,
      `contacts.${contactColumns.title}`,
      `organizations.${organizationColumns.name}`
    ]),
    buildContactViewCondition(query.view, now)
  ]);
  const sortColumn = query.view === 'most-active' ? computedColumns.activityCount : leadScoreColumn;
  return `${buildContactSelect(true, scoreInputs, now)}
${conditions}
ORDER BY ${sortColumn} IS NULL, ${sortColumn} DESC, contacts.${contactColumns.id}
${buildPaging(query.limit, query.offset)}`;
}

export function buildContactsQuery(
  options: { contactID?: string; organizationIDs?: string[] },
  limit: number,
  scoreInputs: ScoreInputs,
  now: Date
): string {
  const conditions = joinConditions([
    options.contactID !== undefined
      ? `contacts.${contactColumns.id} = ${quoteText(options.contactID)}`
      : null,
    options.organizationIDs !== undefined
      ? `contacts.${contactColumns.organizationID} IN (${quoteList(options.organizationIDs)})`
      : null
  ]);
  return `${buildContactSelect(false, scoreInputs, now)}
${conditions}
ORDER BY ${leadScoreColumn} IS NULL, ${leadScoreColumn} DESC
LIMIT ${Math.max(1, Math.floor(limit))}`;
}
