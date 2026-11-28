import { defineModel, definePlay, defineWorkflow } from '@cargo-ai/cdk';
import { z } from 'zod';
import { defineConnectorInUse, readConnectorPick } from './connectors';
import { crmSources, crmSyncCron, pickCrmSlug } from './crmSources';
import { projectModels } from './folders';
import { contactsModel, organizationsModel } from './models';
import { liveWorkspace } from './workspace';

const crmSlug = pickCrmSlug(
  process.env.TILTLY_CRM,
  liveWorkspace !== null ? liveWorkspace.integrationSlugs : null
);

const crmRow = z.looseObject({});

function buildAccountWorkflow(slug: string) {
  return defineWorkflow(
    slug,
    {
      input: crmRow,
      output: z.object({ isSynced: z.boolean() }),
      imports: { organizationsModel }
    },
    ({ model, js }) => {
      const account = js(({ nodes }) => {
        const row = nodes.start;
        const text = (...keys: string[]) => {
          for (const key of keys) {
            const value = row[key];
            if (value !== null && value !== undefined && String(value).trim() !== '') {
              return String(value).trim();
            }
          }
          return '';
        };
        const domain = text('domain', 'Website')
          .toLowerCase()
          .replace(/^[a-z]+:\/\//, '')
          .replace(/^www\./, '')
          .split(/[/?#:]/)[0];
        return {
          crmID: text('id', 'hs_object_id', 'Id'),
          ownerID: text('hubspot_owner_id', 'OwnerId'),
          domain,
          name: text('name', 'Name') || domain,
          industry: text('industry', 'Industry'),
          linkedinURL: text('linkedin_company_page'),
          employeeCount: Number(text('numberofemployees', 'NumberOfEmployees')) || null,
          location: [text('city', 'BillingCity'), text('country', 'BillingCountry')]
            .filter(Boolean)
            .join(', ')
        };
      });
      if (account.domain) {
        const mappings = [
          { columnSlug: 'name', value: account.name },
          { columnSlug: 'website', value: account.domain },
          { columnSlug: 'industry', value: account.industry },
          { columnSlug: 'linkedin_url', value: account.linkedinURL },
          { columnSlug: 'number_of_employees', value: account.employeeCount }
        ];
        const crmMappings = [
          { columnSlug: 'crm_id', value: account.crmID },
          { columnSlug: 'crm_owner_id', value: account.ownerID },
          { columnSlug: 'location', value: account.location },
          { columnSlug: 'is_in_crm', value: true }
        ];
        const existing = model.search({
          modelUuid: organizationsModel.uuid,
          filter: {
            conjonction: 'and',
            groups: [
              {
                conjonction: 'and',
                conditions: [
                  { kind: 'string', columnSlug: 'website', operator: 'is', values: account.domain }
                ]
              }
            ]
          },
          limit: 1
        });
        if (existing.length === 0) {
          model.insert({
            modelUuid: organizationsModel.uuid,
            mappings,
            customMappings: [
              ...crmMappings,
              { columnSlug: 'first_seen_at', value: new Date().toISOString() }
            ]
          });
        } else {
          model.update({
            modelUuid: organizationsModel.uuid,
            matchingColumnSlug: 'website',
            matchingValue: account.domain,
            mappings: [
              { columnSlug: 'name', value: account.name },
              { columnSlug: 'website', value: account.domain },
              { columnSlug: 'industry', value: account.industry || existing[0].industry },
              {
                columnSlug: 'linkedin_url',
                value: account.linkedinURL || existing[0].linkedin_url
              },
              {
                columnSlug: 'number_of_employees',
                value: account.employeeCount ?? existing[0].number_of_employees
              }
            ],
            customMappings: [
              { columnSlug: 'crm_id', value: account.crmID },
              { columnSlug: 'crm_owner_id', value: account.ownerID },
              { columnSlug: 'location', value: account.location || existing[0].custom__location },
              { columnSlug: 'is_in_crm', value: true }
            ]
          });
        }
        return { isSynced: true };
      }
      return { isSynced: false };
    }
  );
}

function buildContactWorkflow(slug: string) {
  return defineWorkflow(
    slug,
    {
      input: crmRow,
      output: z.object({ isSynced: z.boolean() }),
      imports: { organizationsModel, contactsModel }
    },
    ({ model, js }) => {
      const person = js(({ nodes }) => {
        const row = nodes.start;
        const text = (...keys: string[]) => {
          for (const key of keys) {
            const value = row[key];
            if (value !== null && value !== undefined && String(value).trim() !== '') {
              return String(value).trim();
            }
          }
          return '';
        };
        const readAssociatedCompanyID = () => {
          const associations = row.associations ?? row.companies;
          const parsed =
            typeof associations === 'string'
              ? (() => {
                  try {
                    return JSON.parse(associations);
                  } catch {
                    return null;
                  }
                })()
              : associations;
          const list = Array.isArray(parsed) ? parsed : (parsed?.companies ?? parsed?.results);
          const items = Array.isArray(list) ? list : list?.results;
          const first = Array.isArray(items) ? items[0] : null;
          return first ? String(first.id ?? first.toObjectId ?? first) : '';
        };
        return {
          email: text('email', 'Email').toLowerCase(),
          name: [text('firstname', 'FirstName'), text('lastname', 'LastName')]
            .filter(Boolean)
            .join(' '),
          title: text('jobtitle', 'Title'),
          linkedinURL: text('hs_linkedin_url'),
          companyCrmID: text('AccountId', 'associatedcompanyid') || readAssociatedCompanyID()
        };
      });
      if ((person.email || person.linkedinURL) && person.companyCrmID) {
        const organizations = model.search({
          modelUuid: organizationsModel.uuid,
          filter: {
            conjonction: 'and',
            groups: [
              {
                conjonction: 'and',
                conditions: [
                  {
                    kind: 'string',
                    columnSlug: 'custom__crm_id',
                    operator: 'is',
                    values: person.companyCrmID
                  }
                ]
              }
            ]
          },
          limit: 1
        });
        if (organizations.length > 0) {
          const mappings = [
            { columnSlug: 'name', value: person.name || person.email || person.linkedinURL },
            { columnSlug: 'email', value: person.email },
            { columnSlug: 'title', value: person.title },
            { columnSlug: 'linkedin_url', value: person.linkedinURL },
            { columnSlug: 'account_id', value: organizations[0].id }
          ];
          if (person.email) {
            model.upsert({
              modelUuid: contactsModel.uuid,
              matchingColumnSlug: 'email',
              matchingValue: person.email,
              mappings
            });
          } else {
            model.upsert({
              modelUuid: contactsModel.uuid,
              matchingColumnSlug: 'linkedin_url',
              matchingValue: person.linkedinURL,
              mappings
            });
          }
          return { isSynced: true };
        }
      }
      return { isSynced: false };
    }
  );
}

function defineCrmSync(slug: keyof typeof crmSources) {
  const source = crmSources[slug];
  const connector = defineConnectorInUse(slug);
  // A model keeps the connector it was created on. A picked connector gets
  // models of its own, and the deploy removes the previous ones, as when the
  // workspace changes CRM.
  const picked = readConnectorPick(slug);
  const modelPrefix =
    picked !== undefined ? `tiltly_crm_${slug}_${picked.slice(0, 8)}` : `tiltly_crm_${slug}`;
  const accounts = defineModel(`${modelPrefix}_accounts`, {
    connector,
    name: `Tiltly ${slug} target accounts`,
    description: 'Target accounts from the CRM, customers left out. Feeds tiltly_organizations.',
    extractSlug: 'fetchRecords',
    folder: projectModels,
    config: source.accounts,
    schedule: { type: 'cron', cron: crmSyncCron }
  });
  const contacts = defineModel(`${modelPrefix}_contacts`, {
    connector,
    name: `Tiltly ${slug} contacts`,
    description: 'CRM contacts. Only those at a synced target account reach tiltly_contacts.',
    extractSlug: 'fetchRecords',
    folder: projectModels,
    config: source.contacts,
    schedule: { type: 'cron', cron: crmSyncCron }
  });
  const accountsPlay = definePlay(`tiltly-${slug}-accounts-to-organizations`, {
    name: `Tiltly: ${slug} accounts → organizations`,
    model: accounts,
    workflow: buildAccountWorkflow(`tiltly-${slug}-accounts-to-organizations`),
    changeKinds: ['added', 'updated'],
    schedule: { type: 'watch' },
    isEnabled: true
  });
  const contactsPlay = definePlay(`tiltly-${slug}-contacts-to-contacts`, {
    name: `Tiltly: ${slug} contacts → contacts`,
    model: contacts,
    workflow: buildContactWorkflow(`tiltly-${slug}-contacts-to-contacts`),
    changeKinds: ['added', 'updated'],
    schedule: { type: 'watch' },
    isEnabled: true
  });
  return { slug, accounts, contacts, accountsPlay, contactsPlay };
}

export const crmSync = crmSlug ? defineCrmSync(crmSlug) : null;
