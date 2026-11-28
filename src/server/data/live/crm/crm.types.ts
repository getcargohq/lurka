import type { createCRMCompanies } from './crmCompanies';

export type CRMConnector = {
  uuid: string;
  integrationSlug: string;
};

export type CRMUser = {
  value: string;
  label: string;
};

export type CRMCompanyObject = {
  objectType: string;
  domainProperty: string;
  nameProperty: string;
  ownerProperty: string;
};

export type CRMRecord = {
  id?: unknown;
  Id?: unknown;
  properties?: Record<string, unknown>;
  [property: string]: unknown;
};

export type CRMCompanyRequest = {
  name: string;
  domain: string;
};

export type CRMCompany = {
  crmID: string;
  ownerID: string | null;
  ownerName: string | null;
};

export type CRMCompanies = ReturnType<typeof createCRMCompanies>;
