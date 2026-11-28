'use server';

import { getCurrent } from '../cargo/current';

export type SignalOption = { value: string; label: string };

/**
 * The tools Cargo Signals can watch, matching what was typed, from its own
 * list: the value a tech-adoption signal needs is the list's, not free text.
 */
export async function searchSignalTools(query: string): Promise<SignalOption[]> {
  const current = await getCurrent();
  if (current.outcome !== 'picked') return [];
  try {
    const { api } = current.session;
    const { connectors } = await api.connection.connector.list({});
    const connector = connectors.find((candidate) => candidate.integrationSlug === 'cargoSignals');
    if (connector === undefined) return [];
    const { results } = await api.connection.connector.autocomplete({
      connectorUuid: connector.uuid,
      slug: 'listTechnographicTools',
      params: query.trim() !== '' ? { query: query.trim() } : {}
    });
    return results.slice(0, 20).map((result) => ({ value: result.value, label: result.label }));
  } catch {
    return [];
  }
}
