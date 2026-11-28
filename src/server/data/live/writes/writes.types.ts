import type { Api } from '@cargo-ai/api';
import type {
  ImportResult,
  Organization,
  RecordImport,
  Settings,
  SettingsUpdate
} from '../../../../types';
import type { CRMCompanies } from '../crm/crm.types';
import type { modelSlugs } from '../queries/columns';
import type { Row } from '../queries/rows';

export type ModelSlug = (typeof modelSlugs)[keyof typeof modelSlugs];

export type LiveWriteDependencies = {
  api: Api;
  runQuery: (query: string) => Promise<Row[]>;
  getSettings: () => Promise<Settings>;
  crmCompanies: CRMCompanies;
  findOrganization: (organizationID: string, freshRecord?: Row) => Promise<Organization | null>;
  getNow: () => Date;
};

export type OrganizationWrites = {
  saveOrganization: (organizationID: string, shouldSave: boolean) => Promise<Organization | null>;
  addOrganizationToCRM: (organizationID: string) => Promise<Organization | null>;
  recordFeedback: (organizationID: string, isUseful: boolean) => Promise<boolean>;
};

export type SettingsWrites = {
  updateSettings: (update: SettingsUpdate) => Promise<Settings>;
};

export type RecordImports = {
  importRecords: (recordImport: RecordImport) => Promise<ImportResult>;
};

export type LiveWrites = OrganizationWrites & SettingsWrites & RecordImports;
