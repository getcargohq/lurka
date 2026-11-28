import 'server-only';
import type { Api } from '@cargo-ai/api';
import type { CompanyStateValues } from '../../../../types';
import { companyStateColumns, modelSlugs, unifiedTables } from '../queries/columns';
import type { Row } from '../queries/rows';
import { readText } from '../queries/rows';
import { quoteText } from '../queries/sql';
import type { ModelSlug } from './writes.types';

type CompanyStateStore = {
  api: Api;
  runQuery: (query: string) => Promise<Row[]>;
  getModelUuid: (slug: ModelSlug) => Promise<string>;
};

export async function writeCompanyState(
  { api, runQuery, getModelUuid }: CompanyStateStore,
  accountID: string,
  values: CompanyStateValues
): Promise<void> {
  const [modelUuid, existing] = await Promise.all([
    getModelUuid(modelSlugs.companyState),
    runQuery(
      `SELECT ${companyStateColumns.id} FROM ${unifiedTables.companyState} WHERE ${companyStateColumns.accountID} = ${quoteText(accountID)} LIMIT 1`
    )
  ]);
  const data = { [companyStateColumns.accountID]: accountID, ...values };
  const [existingRow] = existing;
  if (existingRow !== undefined) {
    await api.storage.record.update({
      modelUuid,
      id: readText(existingRow, companyStateColumns.id),
      data
    });
    return;
  }
  await api.storage.record.create({ modelUuid, data });
}
