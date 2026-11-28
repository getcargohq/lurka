import type { Api } from '@cargo-ai/api';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Organization, Settings } from '../../../../types';
import { createCRMCompanies } from '../crm/crmCompanies';
import { recentImports } from '../importProgress';
import { buildTestSettings } from '../settings/settings.fixtures';
import { createLiveWrites } from './createLiveWrites';

type RecordedCall = {
  endpoint: string;
  payload: unknown;
};

const settings: Settings = buildTestSettings();

const now = new Date('2026-11-18T12:00:00.000Z');

const unrelatedTool = { uuid: 'enrich-uuid', name: 'Enrich company', triggers: [] };

const alertsTool = { uuid: 'alerts-uuid', name: 'Tiltly: instant alerts', triggers: [] };

function buildFakeApi(
  calls: RecordedCall[],
  failingModelUUID?: string,
  tools: unknown[] = [unrelatedTool, alertsTool]
): Api {
  const record = (endpoint: string) => async (payload: unknown) => {
    calls.push({ endpoint, payload });
    return { record: {} };
  };
  return {
    oauth: {
      meta: {
        get: async () => undefined,
        set: async (payload: unknown) => {
          calls.push({ endpoint: 'setMeta', payload });
        }
      }
    },
    connection: {
      connector: {
        list: async () => ({
          connectors: [{ uuid: 'hubspot-connector-uuid', integrationSlug: 'hubspot' }]
        }),
        autocomplete: async () => ({
          results: [{ value: '2001', label: 'Camille Martin (camille@northwind.example)' }]
        })
      }
    },
    userManagement: {
      user: {
        getCurrent: async () => ({
          user: { email: 'camille@northwind.example', firstName: 'Camille', lastName: 'Martin' }
        })
      }
    },
    orchestration: {
      tool: {
        all: async () => ({ tools }),
        update: async (payload: { uuid: string }) => {
          if (payload.uuid === failingModelUUID) throw new Error('Cargo is unavailable.');
          calls.push({ endpoint: 'updateTool', payload });
          return { tool: payload };
        }
      },
      action: {
        execute: async (payload: { action: { actionSlug: string } }) => {
          calls.push({ endpoint: payload.action.actionSlug, payload });
          return {
            run: { status: 'success', errorMessage: null },
            runContext:
              payload.action.actionSlug === 'insertRecord'
                ? { action: [{ id: '3003', properties: {} }] }
                : {}
          };
        }
      }
    },
    storage: {
      model: {
        all: async () => ({
          models: [
            { slug: 'tiltly_organizations', uuid: 'organizations-uuid' },
            { slug: 'tiltly_contacts', uuid: 'contacts-uuid' },
            { slug: 'tiltly_company_state', uuid: 'company-state-uuid' },
            { slug: 'tiltly_feedback', uuid: 'feedback-uuid' }
          ]
        }),
        update: record('updateModel')
      },
      column: {
        insertCustomValues: record('insertCustomValues'),
        insertCustomValuesBulk: record('insertCustomValuesBulk')
      },
      record: {
        create: record('create'),
        update: record('update'),
        get: async () => ({
          record: { is_saved: false, is_in_crm: false },
          isRefreshing: true
        }),
        createBulk: async (payload: { modelUuid: string; records: unknown[] }) => {
          if (payload.modelUuid === failingModelUUID) throw new Error('Cargo is unavailable.');
          calls.push({ endpoint: 'createBulk', payload });
          return { records: payload.records.map((_, index) => ({ id: `new-${index}` })) };
        }
      }
    }
  } as unknown as Api;
}

function buildWrites(
  existingRows: Record<string, unknown>[] = [],
  runQuery: (query: string) => Promise<Record<string, unknown>[]> = async () => existingRows,
  failingModelUUID?: string,
  tools?: unknown[],
  savedSettings: Settings = settings
) {
  const calls: RecordedCall[] = [];
  const api = buildFakeApi(calls, failingModelUUID, tools);
  const writes = createLiveWrites({
    api,
    runQuery,
    getSettings: async () => savedSettings,
    crmCompanies: createCRMCompanies(api),
    findOrganization: async (organizationID, freshRecord = {}) =>
      organizationID === 'org-1' || organizationID === 'org-in-crm'
        ? ({
            organizationID,
            name: 'Northwind Labs',
            domain: 'northwindlabs.example',
            isSaved: freshRecord.is_saved === true,
            isInCRM: organizationID === 'org-in-crm' || freshRecord.is_in_crm === true,
            crmOwnerName: (freshRecord.crm_owner_name as string | undefined) ?? null
          } as Organization)
        : null,
    getNow: () => now
  });
  return { calls, writes };
}

describe('saving and adding to the CRM', () => {
  it('records the saved flag on the company state of that account', async () => {
    const { calls, writes } = buildWrites();

    await writes.saveOrganization('org-1', true);

    expect(calls).toEqual([
      {
        endpoint: 'create',
        payload: { modelUuid: 'company-state-uuid', data: { account_id: 'org-1', is_saved: true } }
      }
    ]);
  });

  it('updates the company state an account already has', async () => {
    const { calls, writes } = buildWrites([{ id: 'state-1' }]);

    await writes.saveOrganization('org-1', false);

    expect(calls).toEqual([
      {
        endpoint: 'update',
        payload: {
          modelUuid: 'company-state-uuid',
          id: 'state-1',
          data: { account_id: 'org-1', is_saved: false }
        }
      }
    ]);
  });

  it('creates the company in the CRM, then records its CRM id and owner', async () => {
    const { calls, writes } = buildWrites();

    await writes.addOrganizationToCRM('org-1');

    expect(calls.map((call) => call.endpoint)).toEqual(['findRecords', 'insertRecord', 'create']);
    expect(calls[2]?.payload).toEqual({
      modelUuid: 'company-state-uuid',
      data: {
        account_id: 'org-1',
        is_in_crm: true,
        crm_id: '3003',
        crm_owner_id: '2001',
        crm_owner_name: 'Camille Martin'
      }
    });
  });

  it('returns the written values because reads still lag behind the write', async () => {
    const { writes } = buildWrites();

    expect(await writes.saveOrganization('org-1', true)).toMatchObject({ isSaved: true });
    expect(await writes.addOrganizationToCRM('org-1')).toMatchObject({
      isInCRM: true,
      crmOwnerName: 'Camille Martin'
    });
  });

  it('leaves a company that is already in the CRM untouched', async () => {
    const { calls, writes } = buildWrites();

    expect(await writes.addOrganizationToCRM('org-in-crm')).toMatchObject({ isInCRM: true });
    expect(calls).toEqual([]);
  });

  it('reads the company once per save, with the new values already applied', async () => {
    const lookups: Record<string, unknown>[] = [];
    const calls: RecordedCall[] = [];
    const api = buildFakeApi(calls);
    const writes = createLiveWrites({
      api,
      runQuery: async () => [],
      getSettings: async () => settings,
      crmCompanies: createCRMCompanies(api),
      findOrganization: async (organizationID, freshRecord = {}) => {
        lookups.push(freshRecord);
        return { organizationID, isSaved: freshRecord.is_saved === true } as Organization;
      },
      getNow: () => now
    });

    expect(await writes.saveOrganization('org-1', true)).toMatchObject({ isSaved: true });
    expect(lookups).toEqual([{ is_saved: true }]);
  });

  it('writes nothing for an organization that does not exist', async () => {
    const { calls, writes } = buildWrites();

    expect(await writes.saveOrganization('missing', true)).toBeNull();
    expect(await writes.addOrganizationToCRM('missing')).toBeNull();
    expect(calls).toEqual([]);
  });
});

describe('feedback', () => {
  it('creates the first answer and updates it afterwards', async () => {
    const first = buildWrites();
    await first.writes.recordFeedback('org-1', true);
    const second = buildWrites([{ id: 'feedback-1' }]);
    await second.writes.recordFeedback('org-1', false);

    expect(first.calls).toEqual([
      {
        endpoint: 'create',
        payload: {
          modelUuid: 'feedback-uuid',
          data: { organization_id: 'org-1', is_useful: true, answered_at: now.toISOString() }
        }
      }
    ]);
    expect(second.calls[0]).toMatchObject({
      endpoint: 'update',
      payload: { id: 'feedback-1', data: { is_useful: false } }
    });
  });
});

describe('settings', () => {
  it('merges the update into current settings and stores only what changed in the app meta', async () => {
    const { calls, writes } = buildWrites();

    const updated = await writes.updateSettings({ sellerDescription: 'Payroll software.' });

    expect(updated.sellerDescription).toBe('Payroll software.');
    expect(updated.alerts).toEqual(settings.alerts);
    expect(calls).toEqual([
      {
        endpoint: 'setMeta',
        payload: { key: 'seller', value: { description: 'Payroll software.' } }
      }
    ]);
  });

  it('stores what the team sells', async () => {
    const { calls, writes } = buildWrites();

    const updated = await writes.updateSettings({
      sellerDescription: 'Payroll software for clinics.'
    });

    expect(updated.sellerDescription).toBe('Payroll software for clinics.');
    expect(calls).toEqual([
      {
        endpoint: 'setMeta',
        payload: { key: 'seller', value: { description: 'Payroll software for clinics.' } }
      }
    ]);
  });

  it('stores company and lead score settings together under one key', async () => {
    const { calls, writes } = buildWrites();
    const organization = { ...settings.scores.organization, behaviorWeightPercent: 55 };

    const updated = await writes.updateSettings({ scores: { organization } });

    expect(updated.scores.organization.behaviorWeightPercent).toBe(55);
    expect(updated.scores.lead).toEqual(settings.scores.lead);
    expect(calls).toEqual([
      {
        endpoint: 'setMeta',
        payload: { key: 'scores', value: { organization, lead: settings.scores.lead } }
      }
    ]);
  });
});

const bolt = {
  name: 'Bolt',
  domain: 'bolt.io',
  industry: 'Energy',
  employeeCount: 40,
  linkedinURL: '',
  location: 'Oslo',
  importedScore: null
};

const bo = {
  name: 'Bo',
  email: 'bo@bolt.io',
  title: '',
  linkedinURL: '',
  organizationDomain: 'bolt.io',
  importedScore: null
};

describe('importing from CSV', () => {
  beforeEach(() => recentImports.clear());

  it('adds only new organizations and only contacts at a known organization', async () => {
    const { calls, writes } = buildWrites([], async (query) =>
      query.includes('tiltly_organizations')
        ? [{ id: 'org-acme', website: 'https://www.acme.com', first_seen_at: '2026-01-01' }]
        : [{ email: 'known@acme.com' }]
    );

    const result = await writes.importRecords({
      organizations: [
        {
          name: 'Acme',
          domain: 'acme.com',
          industry: '',
          employeeCount: null,
          linkedinURL: '',
          location: '',
          importedScore: null
        },
        {
          name: 'Bolt',
          domain: 'bolt.io',
          industry: 'Energy',
          employeeCount: 40,
          linkedinURL: '',
          location: 'Oslo',
          importedScore: null
        }
      ],
      contacts: [
        {
          name: 'Known',
          email: 'known@acme.com',
          title: '',
          linkedinURL: '',
          organizationDomain: 'acme.com',
          importedScore: null
        },
        {
          name: 'Ada',
          email: 'ada@acme.com',
          title: 'CTO',
          linkedinURL: '',
          organizationDomain: 'acme.com',
          importedScore: null
        },
        {
          name: 'Bo',
          email: 'bo@bolt.io',
          title: '',
          linkedinURL: '',
          organizationDomain: 'bolt.io',
          importedScore: null
        },
        {
          name: 'Stray',
          email: 'stray@gmail.com',
          title: '',
          linkedinURL: '',
          organizationDomain: 'gmail.com',
          importedScore: null
        }
      ]
    });

    expect(result).toEqual({
      addedOrganizationCount: 1,
      addedContactCount: 2,
      skippedContactCount: 2
    });
    expect(calls).toEqual([
      {
        endpoint: 'createBulk',
        payload: {
          modelUuid: 'organizations-uuid',
          records: [
            {
              data: {
                name: 'Bolt',
                website: 'bolt.io',
                industry: 'Energy',
                linkedin_url: '',
                number_of_employees: 40
              }
            }
          ]
        }
      },
      {
        endpoint: 'insertCustomValuesBulk',
        payload: {
          modelUuid: 'organizations-uuid',
          records: [{ id: 'new-0', data: { first_seen_at: now.toISOString(), location: 'Oslo' } }]
        }
      },
      {
        endpoint: 'createBulk',
        payload: {
          modelUuid: 'contacts-uuid',
          records: [
            {
              data: {
                name: 'Ada',
                email: 'ada@acme.com',
                title: 'CTO',
                linkedin_url: '',
                account_id: 'org-acme'
              }
            },
            {
              data: {
                name: 'Bo',
                email: 'bo@bolt.io',
                title: '',
                linkedin_url: '',
                account_id: 'new-0'
              }
            }
          ]
        }
      }
    ]);
  });

  it('fills in first seen and location for a company an earlier import left without them', async () => {
    const { calls, writes } = buildWrites([{ id: 'org-bolt', website: 'bolt.io' }]);

    const result = await writes.importRecords({ organizations: [bolt], contacts: [] });

    expect(result.addedOrganizationCount).toBe(0);
    expect(calls).toEqual([
      {
        endpoint: 'insertCustomValuesBulk',
        payload: {
          modelUuid: 'organizations-uuid',
          records: [
            { id: 'org-bolt', data: { first_seen_at: now.toISOString(), location: 'Oslo' } }
          ]
        }
      }
    ]);
  });

  it('stores imported scores and when they were imported on new and existing records without touching their other details', async () => {
    const { calls, writes } = buildWrites([], async (query) =>
      query.includes('tiltly_organizations')
        ? [{ id: 'org-acme', website: 'acme.com', first_seen_at: '2026-01-01' }]
        : [{ id: 'person-known', email: 'known@acme.com' }]
    );

    await writes.importRecords({
      organizations: [
        { ...bolt, domain: 'acme.com', importedScore: 72 },
        { ...bolt, importedScore: 55 }
      ],
      contacts: [
        { ...bo, email: 'known@acme.com', organizationDomain: 'acme.com', importedScore: 64 },
        { ...bo, importedScore: 81 },
        { ...bo, email: 'unscored@bolt.io' }
      ]
    });

    const customValueWrites = calls.filter((call) => call.endpoint === 'insertCustomValuesBulk');
    expect(customValueWrites).toEqual([
      {
        endpoint: 'insertCustomValuesBulk',
        payload: {
          modelUuid: 'organizations-uuid',
          records: [
            {
              id: 'org-acme',
              data: { organization_score: 72, organization_score_imported_at: now.toISOString() }
            }
          ]
        }
      },
      {
        endpoint: 'insertCustomValuesBulk',
        payload: {
          modelUuid: 'organizations-uuid',
          records: [
            {
              id: 'new-0',
              data: {
                first_seen_at: now.toISOString(),
                location: 'Oslo',
                organization_score: 55,
                organization_score_imported_at: now.toISOString()
              }
            }
          ]
        }
      },
      {
        endpoint: 'insertCustomValuesBulk',
        payload: {
          modelUuid: 'contacts-uuid',
          records: [
            {
              id: 'person-known',
              data: { lead_score: 64, lead_score_imported_at: now.toISOString() }
            }
          ]
        }
      },
      {
        endpoint: 'insertCustomValuesBulk',
        payload: {
          modelUuid: 'contacts-uuid',
          records: [
            { id: 'new-0', data: { lead_score: 81, lead_score_imported_at: now.toISOString() } }
          ]
        }
      }
    ]);
  });

  it('does not add the same rows twice when re-run before Cargo can query them', async () => {
    const { calls, writes } = buildWrites([]);

    await writes.importRecords({ organizations: [bolt], contacts: [bo] });
    const callCountAfterFirstRun = calls.length;
    const rerun = await writes.importRecords({ organizations: [bolt], contacts: [bo] });

    expect(rerun).toEqual({
      addedOrganizationCount: 0,
      addedContactCount: 0,
      skippedContactCount: 1
    });
    expect(calls).toHaveLength(callCountAfterFirstRun);
  });

  it('says how far it got when it fails partway', async () => {
    const { writes } = buildWrites([], undefined, 'contacts-uuid');

    await expect(writes.importRecords({ organizations: [bolt], contacts: [bo] })).rejects.toThrow(
      'Partly imported: 1 of 1 company, 0 of 1 person added. Re-run to finish.'
    );
  });

  it('keeps the original error when nothing was added', async () => {
    const { writes } = buildWrites([], undefined, 'organizations-uuid');

    await expect(writes.importRecords({ organizations: [bolt], contacts: [bo] })).rejects.toThrow(
      'Cargo is unavailable.'
    );
  });
});

describe('scheduling alerts', () => {
  const parisAlerts = {
    isEnabled: true,
    slackChannel: 'sales team',
    slackChannelLabel: '',
    timeZone: 'Europe/Paris'
  };
  const alertsTrigger = {
    name: 'Instant alerts',
    description: null,
    type: 'cron',
    cron: '*/15 * * * *',
    data: parisAlerts
  };

  it('turning alerts on gives the alerts tool a 15-minute trigger carrying the choices', async () => {
    const { calls, writes } = buildWrites();

    await writes.updateSettings({ alerts: parisAlerts });

    expect(calls.map(({ endpoint }) => endpoint)).toEqual(['setMeta', 'updateTool']);
    expect(calls[1]?.payload).toEqual({ uuid: 'alerts-uuid', triggers: [alertsTrigger] });
  });

  const scheduledSettings = { ...settings, alerts: parisAlerts };
  const scheduledTool = { ...alertsTool, triggers: [alertsTrigger] };

  it('a new channel updates the trigger, since the workflow reads it there', async () => {
    const { calls, writes } = buildWrites(
      [],
      undefined,
      undefined,
      [scheduledTool],
      scheduledSettings
    );

    await writes.updateSettings({ alerts: { ...parisAlerts, slackChannel: 'C0TESTCH01' } });

    expect(calls[1]?.payload).toMatchObject({
      triggers: [{ cron: '*/15 * * * *', data: { slackChannel: 'C0TESTCH01' } }]
    });
  });

  it('saving the same choices again writes nothing', async () => {
    const { calls, writes } = buildWrites(
      [],
      undefined,
      undefined,
      [scheduledTool],
      scheduledSettings
    );

    await writes.updateSettings({ alerts: parisAlerts });

    expect(calls).toEqual([]);
  });

  it('turning alerts off stops the schedule', async () => {
    const { calls, writes } = buildWrites(
      [],
      undefined,
      undefined,
      [scheduledTool],
      scheduledSettings
    );

    await writes.updateSettings({ alerts: { ...parisAlerts, isEnabled: false } });

    expect(calls[1]?.payload).toEqual({ uuid: 'alerts-uuid', triggers: [] });
  });

  it('before the alerts tool is deployed, saving still works and schedules nothing', async () => {
    const { calls, writes } = buildWrites([], undefined, undefined, [unrelatedTool]);

    await writes.updateSettings({ alerts: parisAlerts });

    expect(calls.map(({ endpoint }) => endpoint)).toEqual(['setMeta']);
  });

  it('a failed schedule update says the choices are saved and asks to save again', async () => {
    const { calls, writes } = buildWrites([], undefined, 'alerts-uuid');

    await expect(writes.updateSettings({ alerts: parisAlerts })).rejects.toThrow(
      'Your choices are saved, but alerts did not update. Save again in a minute.'
    );
    expect(calls.map(({ endpoint }) => endpoint)).toEqual(['setMeta']);
  });
});
