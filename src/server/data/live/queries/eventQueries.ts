import 'server-only';
import { computedColumns, eventColumns, tables } from './columns';
import { joinConditions, quoteList, quoteText, quoteTimestamp, subtractDays } from './sql';

const activityWeekCount = 12;

export function buildWeeklyActivityQuery(organizationIDs: string[], now: Date): string {
  const since = quoteTimestamp(subtractDays(now, activityWeekCount * 7));
  return `SELECT ${eventColumns.organizationID},
  DIV(TIMESTAMP_DIFF(${quoteTimestamp(now)}, ${eventColumns.occurredAt}, DAY), 7) AS ${computedColumns.weeksAgo},
  COUNT(*) AS ${computedColumns.eventCount}
FROM ${tables.events}
WHERE ${eventColumns.organizationID} IN (${quoteList(organizationIDs)}) AND ${eventColumns.occurredAt} >= ${since}
GROUP BY 1, 2`;
}

export function buildEventsQuery(
  options: { organizationID?: string; contactID?: string; since?: Date },
  now: Date
): string {
  const conditions = joinConditions([
    options.organizationID !== undefined
      ? `${eventColumns.organizationID} = ${quoteText(options.organizationID)}`
      : null,
    options.contactID !== undefined
      ? `${eventColumns.contactID} = ${quoteText(options.contactID)}`
      : null,
    options.since !== undefined
      ? `${eventColumns.occurredAt} >= ${quoteTimestamp(options.since)}`
      : null,
    `${eventColumns.occurredAt} <= ${quoteTimestamp(now)}`
  ]);
  return `SELECT * FROM ${tables.events}
${conditions}
ORDER BY ${eventColumns.occurredAt} DESC
LIMIT 500`;
}
