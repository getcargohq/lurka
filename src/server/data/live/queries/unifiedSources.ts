import { companyStateColumns, sources, unifiedTables } from './columns';

const stateColumns = Object.entries({
  tags: `state.${companyStateColumns.tags}`,
  is_saved: `COALESCE(state.${companyStateColumns.isSaved}, FALSE)`,
  is_in_crm: `COALESCE(state.${companyStateColumns.isInCRM}, FALSE)`,
  crm_id: `state.${companyStateColumns.crmID}`,
  crm_owner_name: `state.${companyStateColumns.crmOwnerName}`,
  crm_owner_id: `state.${companyStateColumns.crmOwnerID}`,
  suggested_message: `state.${companyStateColumns.suggestedMessage}`,
  message_variant: `state.${companyStateColumns.messageVariant}`
})
  .map(([column, expression]) => `${expression} AS ${column}`)
  .join(', ');

const signalCompanies = `${sources.organizations} AS (SELECT feed.*, ${stateColumns} FROM ${unifiedTables.feedCompanies} AS feed LEFT JOIN ${unifiedTables.companyState} AS state ON state.${companyStateColumns.accountID} = feed.id)`;

export function withUnifiedSources(query: string): string {
  if (new RegExp(`\\b${sources.organizations}\\b`).test(query) === false) return query;
  const trimmed = query.trimStart();
  if (/^WITH\s/i.test(trimmed) === true) {
    return `WITH ${signalCompanies},\n${trimmed.replace(/^WITH\s+/i, '')}`;
  }
  return `WITH ${signalCompanies}\n${trimmed}`;
}
