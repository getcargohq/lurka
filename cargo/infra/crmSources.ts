export type CrmSlug = 'hubspot' | 'salesforce';

const customerFilter = (
  propertyName: string,
  operator: 'isNot' | 'notContains',
  value: string
) => ({
  conjonction: 'or' as const,
  groups: [
    { conjonction: 'and' as const, conditions: [{ propertyName, operator: 'isNull' as const }] },
    { conjonction: 'and' as const, conditions: [{ propertyName, operator, values: value }] }
  ]
});

export const crmSources = {
  hubspot: {
    accounts: {
      objectType: 'companies',
      filter: customerFilter('lifecyclestage', 'isNot', 'customer'),
      columnSelectionMode: 'pick',
      selectedPropertiesNames: [
        'name',
        'domain',
        'industry',
        'linkedin_company_page',
        'numberofemployees',
        'city',
        'country',
        'lifecyclestage',
        'hubspot_owner_id'
      ]
    },
    contacts: {
      objectType: 'contacts',
      columnSelectionMode: 'pick',
      selectedPropertiesNames: ['firstname', 'lastname', 'email', 'jobtitle', 'hs_linkedin_url'],
      associationObjectTypes: ['companies']
    }
  },
  salesforce: {
    accounts: {
      objectType: 'Account',
      filter: customerFilter('Type', 'notContains', 'Customer'),
      columnSelectionMode: 'pick',
      selectedFieldsNames: [
        'Id',
        'Name',
        'Website',
        'Industry',
        'NumberOfEmployees',
        'BillingCity',
        'BillingCountry',
        'Type',
        'OwnerId'
      ]
    },
    contacts: {
      objectType: 'Contact',
      columnSelectionMode: 'pick',
      selectedFieldsNames: ['Id', 'FirstName', 'LastName', 'Email', 'Title', 'AccountId']
    }
  }
} as const;

export const crmSyncCron = '0 5 * * *';

export function readCrmSlug(value: string | undefined): CrmSlug | null {
  return value === 'hubspot' || value === 'salesforce' ? value : null;
}

export function pickCrmSlug(
  envValue: string | undefined,
  integrationSlugs: string[] | null
): CrmSlug | null {
  const fromEnv = readCrmSlug(envValue);
  if (fromEnv !== null || integrationSlugs === null) return fromEnv;
  const connected = (['hubspot', 'salesforce'] as const).filter((slug) =>
    integrationSlugs.includes(slug)
  );
  if (connected.length > 1) {
    throw new Error(
      'Both HubSpot and Salesforce are connected. Set TILTLY_CRM=hubspot or TILTLY_CRM=salesforce to pick one.'
    );
  }
  return connected.length > 0 ? connected[0] : null;
}
