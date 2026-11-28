'use server';

import {
  findCsvImportProblem,
  mapImportedContacts,
  mapImportedOrganizations
} from '../../lib/csvImport';
import { csvImportBody } from '../../lib/validators';
import type { CsvImportFiles, ImportResult, ServerActionResult } from '../../types';
import { parseActionInput } from './parseActionInput';
import { runCargoAction } from './runCargoAction';

export async function importCsvFiles(
  files: CsvImportFiles
): Promise<ServerActionResult<ImportResult>> {
  const parsed = parseActionInput(csvImportBody, files);
  if (parsed.outcome === 'notParsed') return parsed.failure;
  const { organizationsCsv, contactsCsv } = parsed.input;
  const organizations = mapImportedOrganizations(
    organizationsCsv === undefined ? '' : organizationsCsv
  );
  const contacts = mapImportedContacts(contactsCsv === undefined ? '' : contactsCsv);
  const problem = findCsvImportProblem(parsed.input, organizations, contacts);
  if (problem !== null) return { isOk: false, message: problem };
  return runCargoAction({
    run: (client) => client.importRecords({ organizations, contacts }),
    messages: { success: 'Imported from CSV.', missing: 'We could not import those files.' },
    refreshesPage: true
  });
}
