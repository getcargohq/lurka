import { extractDomain } from '../server/data/live/mappers';
import type { CsvImportFiles, ImportedContact, ImportedOrganization } from '../types';
import { readCsvRecords } from './csv';

type CsvRecord = Record<string, string>;

function pick(record: CsvRecord, ...headers: string[]): string {
  for (const header of headers) {
    const value = record[header];
    if (value !== undefined && value !== '') return value;
  }
  return '';
}

const sizeSuffixes: Record<string, number> = { k: 1_000, m: 1_000_000 };

export function readEmployeeCount(value: string): number | null {
  const match = value
    .trim()
    .toLowerCase()
    .match(/^\D*(\d[\d,. ]*)\s*([km])?/);
  if (match === null || match[1] === undefined) return null;
  const suffix = match[2] !== undefined ? sizeSuffixes[match[2]] : undefined;
  const multiplier = suffix !== undefined ? suffix : 1;
  if (multiplier > 1) {
    return Math.round(
      Number.parseFloat(match[1].replace(/\s/g, '').replace(',', '.')) * multiplier
    );
  }
  const digits = match[1].replace(/[^\d]/g, '');
  return digits !== '' ? Number(digits) : null;
}

export function readImportedScore(value: string): number | null {
  const text = value.trim().replace(/%$/, '').trim().replace(',', '.');
  if (text === '') return null;
  const score = Number(text);
  return Number.isFinite(score) === true && score >= 0 && score <= 100 ? Math.round(score) : null;
}

export function readImportedDomain(value: string): string {
  const domain = extractDomain(value).replace(/:\d+$/, '').replace(/\.$/, '');
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain) === true ? domain : '';
}

export function mapImportedOrganizations(csvText: string): ImportedOrganization[] {
  const organizations = new Map<string, ImportedOrganization>();
  for (const record of readCsvRecords(csvText)) {
    const domain = readImportedDomain(
      pick(
        record,
        'domain',
        'primary domain',
        'website',
        'website url',
        'company website',
        'url',
        'organization domain',
        'company domain'
      )
    );
    if (domain === '' || organizations.has(domain) === true) continue;
    const name = pick(
      record,
      'name',
      'organization name',
      'organization',
      'company name',
      'company',
      'account name'
    );
    organizations.set(domain, {
      name: name !== '' ? name : domain,
      domain,
      industry: pick(record, 'industry'),
      employeeCount: readEmployeeCount(
        pick(record, 'employee count', 'employees', 'number of employees', 'size')
      ),
      linkedinURL: pick(record, 'linkedin', 'linkedin url', 'organization linkedin'),
      location: pick(record, 'location', 'hq location', 'headquarters', 'country'),
      importedScore: readImportedScore(pick(record, 'organization score', 'score'))
    });
  }
  return [...organizations.values()];
}

export function mapImportedContacts(csvText: string): ImportedContact[] {
  const contacts = new Map<string, ImportedContact>();
  for (const record of readCsvRecords(csvText)) {
    const email = pick(
      record,
      'email',
      'email address',
      'primary email',
      'work email'
    ).toLowerCase();
    if (email === '' || contacts.has(email) === true) continue;
    const fullName = [pick(record, 'first name'), pick(record, 'last name')]
      .filter(Boolean)
      .join(' ');
    const listedName = pick(record, 'full name', 'name');
    const listedDomain = pick(
      record,
      'organization domain',
      'company domain',
      'company website',
      'domain'
    );
    const emailDomain = email.split('@')[1];
    contacts.set(email, {
      name: listedName !== '' ? listedName : fullName !== '' ? fullName : email,
      email,
      title: pick(record, 'title', 'job title'),
      linkedinURL: pick(record, 'linkedin', 'linkedin url'),
      organizationDomain: readImportedDomain(
        listedDomain !== '' ? listedDomain : emailDomain !== undefined ? emailDomain : ''
      ),
      importedScore: readImportedScore(pick(record, 'lead score', 'score'))
    });
  }
  return [...contacts.values()];
}

export function findCsvImportProblem(
  files: CsvImportFiles,
  organizations: ImportedOrganization[],
  contacts: ImportedContact[]
): string | null {
  if (
    files.organizationsCsv !== undefined &&
    files.organizationsCsv !== '' &&
    organizations.length === 0
  ) {
    return 'We found no companies in that file. It needs a Domain or Website column, with one company per row.';
  }
  if (files.contactsCsv !== undefined && files.contactsCsv !== '' && contacts.length === 0) {
    return 'We found no people in that file. It needs an Email column, with one person per row.';
  }
  return null;
}
