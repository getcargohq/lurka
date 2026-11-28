import { defineModel } from '@cargo-ai/cdk';
import {
  buildFeedCompaniesQuery,
  buildFeedEventsQuery,
  buildFeedPeopleQuery
} from '../../src/server/data/live/queries/feedQueries';
import { projectModels } from './folders';

export const organizationsModel = defineModel('tiltly_organizations', {
  kind: 'native',
  name: 'Tiltly organizations',
  description:
    'Accounts Tiltly watches. Standard account columns (website holds the domain) plus score, tags and team state.',
  extractSlug: 'defineAccount',
  folder: projectModels,
  additionalColumns: [
    { kind: 'custom', slug: 'location', type: 'string' },
    { kind: 'custom', slug: 'tags', type: 'array' },
    { kind: 'custom', slug: 'organization_score', type: 'number' },
    { kind: 'custom', slug: 'organization_score_imported_at', type: 'date' },
    { kind: 'custom', slug: 'first_seen_at', type: 'date' },
    { kind: 'custom', slug: 'is_saved', type: 'boolean' },
    { kind: 'custom', slug: 'is_in_crm', type: 'boolean' },
    { kind: 'custom', slug: 'crm_owner_name', type: 'string' },
    { kind: 'custom', slug: 'crm_owner_id', type: 'string' },
    { kind: 'custom', slug: 'crm_id', type: 'string' },
    { kind: 'custom', slug: 'suggested_message', type: 'string' },
    { kind: 'custom', slug: 'message_variant', type: 'number' }
  ]
});

export const contactsModel = defineModel('tiltly_contacts', {
  kind: 'native',
  name: 'Tiltly contacts',
  description:
    'People at watched accounts. Standard contact columns plus lead score and activity dates.',
  extractSlug: 'defineContact',
  folder: projectModels,
  additionalColumns: [
    { kind: 'custom', slug: 'location', type: 'string' },
    { kind: 'custom', slug: 'lead_score', type: 'number' },
    { kind: 'custom', slug: 'lead_score_imported_at', type: 'date' },
    { kind: 'custom', slug: 'tags', type: 'array' },
    { kind: 'custom', slug: 'key_factors', type: 'array' },
    { kind: 'custom', slug: 'relationship_note', type: 'string' },
    { kind: 'custom', slug: 'joined_organization_at', type: 'date' },
    { kind: 'custom', slug: 'last_active_at', type: 'date' }
  ]
});

const feedSchedule = { type: 'cron', cron: '*/10 * * * *' } as const;

export const feedEventsModel = defineModel('tiltly_feed_events', {
  kind: 'native',
  name: 'Tiltly events',
  description:
    'One row per signal event from the Cargo Signals models Tiltly manages, read from the unified account events.',
  extractSlug: 'defineQuery',
  folder: projectModels,
  config: { query: buildFeedEventsQuery(), idColumnSlug: 'id', titleColumnSlug: 'summary' },
  schedule: feedSchedule
});

export const feedCompaniesModel = defineModel('tiltly_feed_companies', {
  kind: 'native',
  name: 'Tiltly companies',
  description:
    'One row per company with a signal event, described by its latest event and linked to its unified account.',
  extractSlug: 'defineQuery',
  folder: projectModels,
  config: { query: buildFeedCompaniesQuery(), idColumnSlug: 'id', titleColumnSlug: 'name' },
  schedule: feedSchedule
});

export const feedPeopleModel = defineModel('tiltly_feed_people', {
  kind: 'native',
  name: 'Tiltly people',
  description: 'One row per person a signal event names, at the company of that event.',
  extractSlug: 'defineQuery',
  folder: projectModels,
  config: { query: buildFeedPeopleQuery(), idColumnSlug: 'id', titleColumnSlug: 'name' },
  schedule: feedSchedule
});

export const companyStateModel = defineModel('tiltly_company_state', {
  kind: 'native',
  name: 'Tiltly company state',
  description:
    'What the team did with a company: saved it, added it to the CRM, the suggested first message. One row per unified account.',
  extractSlug: 'defineCustom',
  folder: projectModels,
  config: {
    columns: [
      { slug: 'account_id', type: 'string' },
      { slug: 'tags', type: 'array' },
      { slug: 'is_saved', type: 'boolean' },
      { slug: 'is_in_crm', type: 'boolean' },
      { slug: 'crm_id', type: 'string' },
      { slug: 'crm_owner_id', type: 'string' },
      { slug: 'crm_owner_name', type: 'string' },
      { slug: 'suggested_message', type: 'string' },
      { slug: 'message_variant', type: 'number' }
    ]
  }
});

export const feedbackModel = defineModel('tiltly_feedback', {
  kind: 'native',
  name: 'Tiltly feedback',
  description: 'Was this useful answers, one row per organization.',
  extractSlug: 'defineCustom',
  folder: projectModels,
  config: {
    columns: [
      { slug: 'organization_id', type: 'string' },
      { slug: 'is_useful', type: 'boolean' },
      { slug: 'answered_at', type: 'date' }
    ]
  }
});

export const deliveriesModel = defineModel('tiltly_deliveries', {
  kind: 'native',
  name: 'Tiltly deliveries',
  description:
    'One row per daily list or alert sent, so a retried run never sends the same thing twice.',
  extractSlug: 'defineCustom',
  folder: projectModels,
  config: {
    columns: [
      { slug: 'delivery_key', type: 'string' },
      { slug: 'kind', type: 'string' },
      { slug: 'destinations', type: 'string' },
      { slug: 'sent_at', type: 'date' }
    ]
  }
});
