export type ImportedOrganization = {
  name: string;
  domain: string;
  industry: string;
  employeeCount: number | null;
  linkedinURL: string;
  location: string;
  importedScore: number | null;
};

export type ImportedContact = {
  name: string;
  email: string;
  title: string;
  linkedinURL: string;
  organizationDomain: string;
  importedScore: number | null;
};

export type RecordImport = {
  organizations: ImportedOrganization[];
  contacts: ImportedContact[];
};

export type CsvImportFiles = {
  organizationsCsv?: string;
  contactsCsv?: string;
};

export type ImportResult = {
  addedOrganizationCount: number;
  addedContactCount: number;
  skippedContactCount: number;
};
