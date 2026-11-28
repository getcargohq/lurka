import { describe, expect, it } from 'vitest';
import { detectDelimiter, parseCsv } from './csv';
import {
  findCsvImportProblem,
  mapImportedContacts,
  mapImportedOrganizations,
  readEmployeeCount,
  readImportedDomain,
  readImportedScore
} from './csvImport';

describe('parseCsv', () => {
  it('reads quoted cells with commas, quotes and line breaks', () => {
    const text = '﻿Name,Note\r\n"Acme, Inc.","Said ""hi""\nthen left"\r\n\r\nBolt,\n';

    expect(parseCsv(text)).toEqual([
      ['Name', 'Note'],
      ['Acme, Inc.', 'Said "hi"\nthen left'],
      ['Bolt', '']
    ]);
  });
});

describe('organizations CSV', () => {
  it('maps export headers in any case and keeps one row per domain', () => {
    const csvText = [
      'Organization Name,Website,Industry,Employee Count,LinkedIn URL,Location',
      'Acme,https://www.acme.com/about,Software,"1,200",https://linkedin.com/company/acme,Paris',
      'Acme duplicate,acme.com,,,,',
      'No website,,,,,'
    ].join('\n');

    expect(mapImportedOrganizations(csvText)).toEqual([
      {
        name: 'Acme',
        domain: 'acme.com',
        industry: 'Software',
        employeeCount: 1200,
        linkedinURL: 'https://linkedin.com/company/acme',
        location: 'Paris',
        importedScore: null
      }
    ]);
  });
});

describe('people CSV', () => {
  it('builds names, lowercases emails and finds the company domain', () => {
    const csvText = [
      'First Name,Last Name,Email,Job Title,Organization Domain',
      'Ada,Lovelace,Ada@Acme.com,CTO,',
      'Grace,Hopper,grace@navy.mil,Admiral,https://bolt.io',
      ',,,,'
    ].join('\n');

    expect(mapImportedContacts(csvText)).toEqual([
      {
        name: 'Ada Lovelace',
        email: 'ada@acme.com',
        title: 'CTO',
        linkedinURL: '',
        organizationDomain: 'acme.com',
        importedScore: null
      },
      {
        name: 'Grace Hopper',
        email: 'grace@navy.mil',
        title: 'Admiral',
        linkedinURL: '',
        organizationDomain: 'bolt.io',
        importedScore: null
      }
    ]);
  });
});

describe('imported scores', () => {
  it('keeps a score from 0 to 100 and ignores anything else', () => {
    const csvText = [
      'Name,Domain,Organization Score',
      'Acme,acme.com,87',
      'Bolt,bolt.io,64.6',
      'Cove,cove.dev,',
      'Dune,dune.app,High',
      'Echo,echo.ai,140'
    ].join('\n');

    expect(
      mapImportedOrganizations(csvText).map((organization) => organization.importedScore)
    ).toEqual([87, 65, null, null, null]);
  });

  it('reads a lead score for people', () => {
    const csvText = ['Email,Lead Score', 'ada@acme.com,72'].join('\n');

    expect(mapImportedContacts(csvText)[0]?.importedScore).toBe(72);
  });
});

describe('spreadsheet exports from other locales and tools', () => {
  it('reads files separated by semicolons or tabs', () => {
    expect(detectDelimiter('Name;Website\nAcme;acme.example')).toBe(';');
    expect(detectDelimiter('Name\tWebsite\nAcme\tacme.example')).toBe('\t');
    expect(detectDelimiter('"Name;Inc",Website\n')).toBe(',');
    expect(
      mapImportedOrganizations('Name;Website\nAcme;acme.example').map((row) => row.domain)
    ).toEqual(['acme.example']);
  });

  it('keeps the rows after a cell with a stray opening quote', () => {
    const csvText = [
      'Name,Website',
      'Acme,acme.example',
      '"Bolt,bolt.example',
      'Cog,cog.example'
    ].join('\n');

    expect(mapImportedOrganizations(csvText).map((row) => row.domain)).toEqual([
      'acme.example',
      'bolt.example',
      'cog.example'
    ]);
  });

  it('accepts Company and Website URL headers', () => {
    expect(mapImportedOrganizations('Company,Website URL\nAcme,acme.example')).toEqual([
      expect.objectContaining({ name: 'Acme', domain: 'acme.example' })
    ]);
  });
});

describe('cell values', () => {
  it('reads company size ranges and short forms as the smallest number', () => {
    expect(readEmployeeCount('51-200')).toBe(51);
    expect(readEmployeeCount('1,001-5,000')).toBe(1001);
    expect(readEmployeeCount('10,001+')).toBe(10001);
    expect(readEmployeeCount('10k+')).toBe(10000);
    expect(readEmployeeCount('1.5K')).toBe(1500);
    expect(readEmployeeCount('1,200')).toBe(1200);
    expect(readEmployeeCount('unknown')).toBeNull();
  });

  it('reads scores written as percentages or with a decimal comma', () => {
    expect(readImportedScore('85%')).toBe(85);
    expect(readImportedScore('85,5')).toBe(86);
    expect(readImportedScore('101')).toBeNull();
    expect(readImportedScore('')).toBeNull();
  });

  it('cleans websites down to one domain and drops text that is not a domain', () => {
    expect(readImportedDomain('https://www.Acme.example:8080/about')).toBe('acme.example');
    expect(readImportedDomain('acme.example.')).toBe('acme.example');
    expect(readImportedDomain('Acme Inc')).toBe('');
    expect(readImportedDomain('acme')).toBe('');
  });
});

describe('findCsvImportProblem', () => {
  it('explains a company file with no usable rows', () => {
    expect(findCsvImportProblem({ organizationsCsv: 'Name\nAcme' }, [], [])).toBe(
      'We found no companies in that file. It needs a Domain or Website column, with one company per row.'
    );
  });

  it('explains a people file with no usable rows', () => {
    expect(findCsvImportProblem({ contactsCsv: 'Name\nAda' }, [], [])).toBe(
      'We found no people in that file. It needs an Email column, with one person per row.'
    );
  });

  it('lets a file with rows through', () => {
    const organizations = mapImportedOrganizations('Website\nacme.example');
    expect(
      findCsvImportProblem({ organizationsCsv: 'Website\nacme.example' }, organizations, [])
    ).toBeNull();
  });
});
