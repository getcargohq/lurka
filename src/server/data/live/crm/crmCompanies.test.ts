import type { Api } from '@cargo-ai/api';
import { describe, expect, it } from 'vitest';
import {
  createCRMCompanies,
  crmFailureMessage,
  findOwnerIDByEmail,
  noCRMMessage
} from './crmCompanies';

type ExecutedAction = {
  actionSlug: string;
  connectorUUID: string;
  data: Record<string, unknown>;
};

type FakeCRMOptions = {
  existingCompanies?: Record<string, unknown>[];
  connectors?: { uuid: string; integrationSlug: string }[];
  repEmail?: string;
  failingActionSlug?: string;
};

const hubspotConnector = {
  uuid: 'hubspot-connector-uuid',
  integrationSlug: 'hubspot'
};

const hubspotUsers = [{ value: '2001', label: 'Ana Ruiz (ana@northwind.example)' }];

function buildHubspotCompany(id: string, properties: Record<string, unknown>) {
  return {
    id,
    properties,
    createdAt: '2026-11-18T17:40:48.487Z',
    updatedAt: '2026-11-18T17:49:21.059Z',
    archived: false
  };
}

function buildFakeCRM({
  existingCompanies = [],
  connectors = [{ uuid: 'slack-uuid', integrationSlug: 'slack' }, hubspotConnector],
  repEmail = 'ana@northwind.example',
  failingActionSlug
}: FakeCRMOptions = {}) {
  const executed: ExecutedAction[] = [];
  const api = {
    connection: {
      connector: {
        list: async () => ({ connectors }),
        autocomplete: async () => ({ results: hubspotUsers })
      }
    },
    userManagement: {
      user: {
        getCurrent: async () => ({
          user: { email: repEmail, firstName: 'Ana', lastName: 'Ruiz' }
        })
      }
    },
    orchestration: {
      action: {
        execute: async ({
          action,
          data
        }: {
          action: { actionSlug: string; connectorUuid: string };
          data: Record<string, unknown>;
        }) => {
          executed.push({
            actionSlug: action.actionSlug,
            connectorUUID: action.connectorUuid,
            data
          });
          if (action.actionSlug === failingActionSlug) {
            return { run: { status: 'error', errorMessage: 'HubSpot answered 500' } };
          }
          if (action.actionSlug === 'findRecords') {
            return {
              run: { status: 'success', errorMessage: null },
              runContext: existingCompanies.length > 0 ? { action: existingCompanies } : {}
            };
          }
          const mappings = data.mappings as { propertyName: string; value: unknown }[];
          return {
            run: { status: 'success', errorMessage: null },
            runContext: {
              action: [
                buildHubspotCompany(
                  '3003',
                  Object.fromEntries(
                    mappings.map((mapping) => [mapping.propertyName, mapping.value])
                  )
                )
              ]
            }
          };
        }
      }
    }
  } as unknown as Api;
  return { executed, crmCompanies: createCRMCompanies(api) };
}

const newCompany = { name: 'Tiltly Test CRM Alpha', domain: 'tiltly-test-crm-alpha.example' };

describe('adding a company to the CRM', () => {
  it('creates a company the CRM does not have, owned by the rep', async () => {
    const { executed, crmCompanies } = buildFakeCRM();

    const company = await crmCompanies.addCompany(newCompany);

    expect(executed).toEqual([
      {
        actionSlug: 'findRecords',
        connectorUUID: hubspotConnector.uuid,
        data: {
          objectType: 'companies',
          criterias: [{ propertyName: 'domain', value: 'tiltly-test-crm-alpha.example' }]
        }
      },
      {
        actionSlug: 'insertRecord',
        connectorUUID: hubspotConnector.uuid,
        data: {
          objectType: 'companies',
          mappings: [
            { propertyName: 'name', value: 'Tiltly Test CRM Alpha' },
            { propertyName: 'domain', value: 'tiltly-test-crm-alpha.example' },
            { propertyName: 'hubspot_owner_id', value: '2001' }
          ]
        }
      }
    ]);
    expect(company).toEqual({
      crmID: '3003',
      ownerID: '2001',
      ownerName: 'Ana Ruiz'
    });
  });

  it('links a company already in the CRM without changing it or its owner', async () => {
    const { executed, crmCompanies } = buildFakeCRM({
      existingCompanies: [
        buildHubspotCompany('3001', {
          domain: 'contoso-labs.example',
          hubspot_owner_id: '2001',
          name: 'Contoso Labs'
        })
      ]
    });

    const company = await crmCompanies.addCompany({
      name: 'Contoso Labs',
      domain: 'contoso-labs.example'
    });

    expect(executed.map((action) => action.actionSlug)).toEqual(['findRecords']);
    expect(company).toEqual({
      crmID: '3001',
      ownerID: '2001',
      ownerName: 'Ana Ruiz'
    });
  });

  it('links an existing company that has no owner without claiming it', async () => {
    const { executed, crmCompanies } = buildFakeCRM({
      existingCompanies: [buildHubspotCompany('3002', { hubspot_owner_id: null })]
    });

    expect(await crmCompanies.addCompany(newCompany)).toEqual({
      crmID: '3002',
      ownerID: null,
      ownerName: null
    });
    expect(executed.map((action) => action.actionSlug)).toEqual(['findRecords']);
  });

  it('creates the company with no owner when the rep is not a CRM user', async () => {
    const { executed, crmCompanies } = buildFakeCRM({ repEmail: 'someone.else@example.com' });

    const company = await crmCompanies.addCompany(newCompany);

    expect(executed[1]?.data.mappings).toEqual([
      { propertyName: 'name', value: 'Tiltly Test CRM Alpha' },
      { propertyName: 'domain', value: 'tiltly-test-crm-alpha.example' }
    ]);
    expect(company).toMatchObject({ ownerID: null, ownerName: null });
  });

  it('tells the rep to ask an admin when no CRM is connected', async () => {
    const { executed, crmCompanies } = buildFakeCRM({
      connectors: [{ uuid: 'slack-uuid', integrationSlug: 'slack' }]
    });

    await expect(crmCompanies.addCompany(newCompany)).rejects.toThrow(noCRMMessage);
    expect(executed).toEqual([]);
  });

  it('stops before creating anything when the lookup fails', async () => {
    const { executed, crmCompanies } = buildFakeCRM({ failingActionSlug: 'findRecords' });

    await expect(crmCompanies.addCompany(newCompany)).rejects.toThrow(crmFailureMessage);
    expect(executed.map((action) => action.actionSlug)).toEqual(['findRecords']);
  });

  it('reports a failed create without the CRM error text', async () => {
    const { crmCompanies } = buildFakeCRM({ failingActionSlug: 'insertRecord' });

    await expect(crmCompanies.addCompany(newCompany)).rejects.toThrow(crmFailureMessage);
  });
});

describe('findOwnerIDByEmail', () => {
  it('matches the email inside the CRM user label, ignoring case', () => {
    expect(findOwnerIDByEmail(hubspotUsers, 'Ana@Northwind.Example')).toBe('2001');
  });

  it('finds no owner for an unknown or empty email', () => {
    expect(findOwnerIDByEmail(hubspotUsers, 'ana@example.com')).toBeNull();
    expect(findOwnerIDByEmail(hubspotUsers, '')).toBeNull();
    expect(findOwnerIDByEmail([{ value: '105', label: 'Ana Ruiz' }], 'ana@example.com')).toBeNull();
  });
});
