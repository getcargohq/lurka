import { sampleLeadID, signalModelPrefix, unifiedTables } from './columns';

const signalRowsName = 'signal_rows';

const domainFromWebsite = (expression: string): string =>
  `REGEXP_EXTRACT(LOWER(COALESCE(${expression}, '')), r'^(?:[a-z]+://)?(?:www\\.)?([^/?\\x23:]+)')`;

const property = (path: string): string => `JSON_VALUE(signal_row.properties, '$.${path}')`;

const momentSlug = `CASE ${property('signal_type')}
    WHEN 'fundraising' THEN 'raised-money'
    WHEN 'job_offers' THEN 'hiring'
    WHEN 'job_changes' THEN 'fan-changed-jobs'
    WHEN 'social_mentions' THEN 'posted-about-problem'
    WHEN 'tech_adoption' THEN 'started-using-tool'
    ELSE ${property('signal_type')}
  END`;

const contactName = `TRIM(CONCAT(COALESCE(${property('contact.first_name')}, ''), ' ', COALESCE(${property('contact.last_name')}, '')))`;

const summary = `COALESCE(
    NULLIF(${property('data.article_summary')}, ''),
    IF(${property('signal_type')} = 'job_offers', CONCAT('Hiring a ', ${property('data.job_offer_title')}), NULL),
    IF(${property('signal_type')} = 'job_changes', CONCAT(${contactName}, ' started as ', ${property('contact.title')}), NULL),
    NULLIF(${property('data.post_content')}, ''),
    NULLIF(${property('data.tracked_tool')}, ''),
    ${property('last_signal')}
  )`;

const sourceURL = `COALESCE(
    NULLIF(${property('data.article_source_url')}, ''),
    NULLIF(${property('data.job_offer_url')}, ''),
    NULLIF(${property('data.post_url')}, ''),
    NULLIF(${property('contact.linkedin_profile_url')}, ''),
    ''
  )`;

const signalRows = `${signalRowsName} AS (
  SELECT
    account_event.id,
    account_event.account_id AS organization_id,
    NULLIF(JSON_VALUE(account_event.properties, '$.contact.lead_id'), '') AS contact_id,
    account_event.occurred_at,
    account_event.properties
  FROM ${unifiedTables.accountEvents} AS account_event
  WHERE account_event.model_slug LIKE '${signalModelPrefix}%'
    AND COALESCE(JSON_VALUE(account_event.properties, '$.id'), '') != '${sampleLeadID}'
)`;

export function buildFeedEventsQuery(): string {
  return `WITH ${signalRows}
  SELECT
    signal_row.id,
    signal_row.organization_id,
    signal_row.contact_id,
    ${momentSlug} AS moment_slug,
    ${summary} AS summary,
    COALESCE(${property('last_signal')}, '') AS source_label,
    ${sourceURL} AS source_url,
    signal_row.occurred_at,
    SAFE_CAST(${property('_emitted_at')} AS TIMESTAMP) AS _emitted_at
  FROM ${signalRowsName} AS signal_row`;
}

export function buildFeedCompaniesQuery(): string {
  return `WITH ${signalRows}
  SELECT
    signal_row.organization_id AS id,
    COALESCE(NULLIF(${property('company.name')}, ''), account_match.domain) AS name,
    COALESCE(account_match.domain, ${domainFromWebsite(property('company.website'))}) AS website,
    COALESCE(${property('company.industry')}, '') AS industry,
    COALESCE(${property('company.linkedin_url')}, '') AS linkedin_url,
    COALESCE(${property('company.description')}, '') AS description,
    SAFE_CAST(${property('company.employee_count')} AS INT64) AS number_of_employees,
    COALESCE(NULLIF(${property('company.location')}, ''), ${property('company.headquarters')}, '') AS location,
    CAST(NULL AS FLOAT64) AS organization_score,
    CAST(NULL AS TIMESTAMP) AS organization_score_imported_at,
    signal_row.first_seen_at AS first_seen_at,
    SAFE_CAST(${property('_emitted_at')} AS TIMESTAMP) AS _emitted_at
  FROM (
    SELECT
      ${signalRowsName}.*,
      MIN(occurred_at) OVER (PARTITION BY organization_id) AS first_seen_at,
      ROW_NUMBER() OVER (PARTITION BY organization_id ORDER BY occurred_at DESC) AS recency
    FROM ${signalRowsName}
    WHERE organization_id IS NOT NULL
  ) AS signal_row
  LEFT JOIN ${unifiedTables.accounts} AS account_match ON account_match.id = signal_row.organization_id
  WHERE signal_row.recency = 1`;
}

export function buildFeedPeopleQuery(): string {
  return `WITH ${signalRows}
  SELECT
    signal_row.contact_id AS id,
    signal_row.organization_id AS account_id,
    ${contactName} AS name,
    COALESCE(${property('contact.title')}, '') AS title,
    COALESCE(${property('contact.email')}, '') AS email,
    COALESCE(${property('contact.linkedin_profile_url')}, '') AS linkedin_url,
    COALESCE(${property('contact.location')}, '') AS location,
    CAST(NULL AS FLOAT64) AS lead_score,
    CAST(NULL AS TIMESTAMP) AS lead_score_imported_at,
    CAST(NULL AS STRING) AS tags,
    CAST(NULL AS STRING) AS key_factors,
    CAST(NULL AS STRING) AS relationship_note,
    IF(${property('signal_type')} = 'job_changes', signal_row.occurred_at, NULL) AS joined_organization_at,
    signal_row.occurred_at AS last_active_at
  FROM (
    SELECT
      ${signalRowsName}.*,
      ROW_NUMBER() OVER (PARTITION BY contact_id ORDER BY occurred_at DESC) AS recency
    FROM ${signalRowsName}
    WHERE organization_id IS NOT NULL
  ) AS signal_row
  WHERE signal_row.recency = 1
    AND signal_row.contact_id IS NOT NULL
    AND (${contactName} != '' OR COALESCE(${property('contact.linkedin_profile_url')}, '') != '')`;
}
