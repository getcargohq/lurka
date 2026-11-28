export const modelSlugs = {
  organizations: 'tiltly_organizations',
  contacts: 'tiltly_contacts',
  companyState: 'tiltly_company_state',
  feedEvents: 'tiltly_feed_events',
  feedCompanies: 'tiltly_feed_companies',
  feedPeople: 'tiltly_feed_people',
  feedback: 'tiltly_feedback'
} as const;

export const signalModelPrefix = 'tiltly_signal_';

/** The placeholder row Cargo Signals stores in each new signal model. It is not a lead. */
export const sampleLeadID = 'sample-lead-id';

export const sources = {
  organizations: 'signal_companies'
} as const;

export const unifiedTables = {
  accounts: 'object.accounts',
  accountEvents: 'object.account_events',
  feedCompanies: `object.${modelSlugs.feedCompanies}`,
  companyState: `object.${modelSlugs.companyState}`
} as const;

export const tables = {
  organizations: sources.organizations,
  contacts: `object.${modelSlugs.feedPeople}`,
  events: `object.${modelSlugs.feedEvents}`,
  watchlistOrganizations: `object.${modelSlugs.organizations}`,
  watchlistContacts: `object.${modelSlugs.contacts}`,
  feedback: `object.${modelSlugs.feedback}`
} as const;

export const watchlistColumns = {
  firstSeenAt: 'custom__first_seen_at'
} as const;

export const companyStateColumns = {
  id: 'id',
  accountID: 'account_id',
  tags: 'tags',
  isSaved: 'is_saved',
  isInCRM: 'is_in_crm',
  crmID: 'crm_id',
  crmOwnerName: 'crm_owner_name',
  crmOwnerID: 'crm_owner_id',
  suggestedMessage: 'suggested_message',
  messageVariant: 'message_variant'
} as const;

export const customColumnPrefix = 'custom__';

export const organizationColumns = {
  id: 'id',
  name: 'name',
  website: 'website',
  industry: 'industry',
  linkedinURL: 'linkedin_url',
  about: 'description',
  employeeCount: 'number_of_employees',
  location: 'location',
  tags: 'tags',
  score: 'organization_score',
  scoreImportedAt: 'organization_score_imported_at',
  firstSeenAt: 'first_seen_at',
  isSaved: 'is_saved',
  isInCRM: 'is_in_crm',
  crmID: 'crm_id',
  crmOwnerName: 'crm_owner_name',
  crmOwnerID: 'crm_owner_id',
  suggestedMessage: 'suggested_message',
  messageVariant: 'message_variant'
} as const;

export const contactColumns = {
  id: 'id',
  organizationID: 'account_id',
  name: 'name',
  title: 'title',
  email: 'email',
  linkedinURL: 'linkedin_url',
  location: 'location',
  leadScore: 'lead_score',
  leadScoreImportedAt: 'lead_score_imported_at',
  tags: 'tags',
  keyFactors: 'key_factors',
  relationshipNote: 'relationship_note',
  joinedOrganizationAt: 'joined_organization_at',
  lastActiveAt: 'last_active_at'
} as const;

export const eventColumns = {
  id: 'id',
  organizationID: 'organization_id',
  contactID: 'contact_id',
  momentSlug: 'moment_slug',
  summary: 'summary',
  sourceLabel: 'source_label',
  sourceURL: 'source_url',
  occurredAt: 'occurred_at',
  emittedAt: '_emitted_at'
} as const;

export const computedColumns = {
  organizationName: 'organization_name',
  contactCount: 'contact_count',
  newContactCount: 'new_contact_count',
  contactGrowthPercent: 'contact_growth_percent',
  activityCount: 'activity_count',
  lastActivityAt: 'last_activity_at',
  weeksAgo: 'weeks_ago',
  eventCount: 'event_count',
  totalCount: 'total_count',
  scorePoints: 'score_points',
  rankedScore: 'ranked_score',
  scoreFactorSlugs: 'score_factor_slugs',
  isRecentlyNotUseful: 'is_recently_not_useful',
  importedScore: 'imported_score',
  holdsImportedScore: 'holds_imported_score',
  isImportTimeMissing: 'is_import_time_missing',
  latestEventAddedAt: 'latest_event_added_at',
  leadPoints: 'lead_points',
  leadRankedScore: 'lead_ranked_score',
  leadFactorSlugs: 'lead_factor_slugs'
} as const;

export const feedbackColumns = {
  id: 'id',
  organizationID: 'organization_id',
  isUseful: 'is_useful',
  answeredAt: 'answered_at'
} as const;
