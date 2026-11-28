import 'server-only';
import type { Api } from '@cargo-ai/api';
import { sampleLeadID, signalModelPrefix } from '../queries/columns';
import type { Row } from '../queries/rows';
import { readNumber } from '../queries/rows';

/**
 * How many companies the workspace's signals have found, counted in the signal
 * models themselves. Cargo takes up to about two hours to match a new company,
 * so these show up here before they reach the feed.
 */
export async function countFoundCompanies(
  api: Api,
  runQuery: (query: string) => Promise<Row[]>
): Promise<number> {
  const [{ models }, { datasets }] = await Promise.all([
    api.storage.model.all(),
    api.storage.dataset.all()
  ]);
  const selects = models
    .filter((model) => model.slug.startsWith(signalModelPrefix) === true)
    .flatMap((model) => {
      const dataset = datasets.find((candidate) => candidate.uuid === model.datasetUuid);
      return dataset !== undefined
        ? [
            `SELECT computed__company_domain AS company_domain FROM ${dataset.slug}.${model.slug} WHERE id != '${sampleLeadID}'`
          ]
        : [];
    });
  if (selects.length === 0) return 0;
  // One count over every signal, so a company two signals found counts once.
  const rows = await runQuery(
    `SELECT COUNT(DISTINCT company_domain) AS company_count FROM (${selects.join(' UNION ALL ')})`
  );
  return rows[0] !== undefined ? readNumber(rows[0], 'company_count') : 0;
}
