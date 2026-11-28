import 'server-only';
import { randomBytes } from 'node:crypto';
import type { Api } from '@cargo-ai/api';
import {
  buildSignalConfig,
  readSignal,
  type SignalModel,
  signalKindInfo,
  signalModelNamePrefix
} from '../../../../lib/signals';
import type { Signal, SignalDraft, SignalKind } from '../../../../types';
import { RequestProblemError } from '../errors';
import { forgetModelUuids, loadModelUuid } from '../modelUuids';
import { modelSlugs, signalModelPrefix } from '../queries/columns';

const missingConnectorMessage =
  'Cargo Signals could not be added to this workspace. Add it from Connectors in Cargo, then try again.';
const notOursMessage = 'That signal was not made here, so it can only be changed in Cargo.';

type AdditionalColumn = Parameters<Api['storage']['column']['create']>[0]['column'];

/** A column holding a value Cargo Signals nests under `company`. */
function buildCompanyColumn(slug: string, label: string, path: string): AdditionalColumn {
  return {
    kind: 'computed',
    slug,
    label,
    type: 'string',
    expression: {
      kind: 'templateExpression',
      expression: `{{ record.${path} }}`,
      instructTo: 'none',
      fromRecipe: false
    },
    columnsUsed: ['company']
  };
}

/**
 * Cargo matches an event to its company on flat columns only, and Cargo
 * Signals nests the company's website and LinkedIn page under `company`. Each
 * signal copies them into computed columns and is unified as an account event
 * on those, whatever its kind: the feed reads one table, and a company no list
 * holds yet becomes an account.
 */
const companyColumns = [
  buildCompanyColumn('company_domain', 'Company domain', 'company.website'),
  buildCompanyColumn('company_linkedin_url', 'Company LinkedIn', 'company.linkedin_url')
];

const accountEventUnification = {
  source: 'custom' as const,
  type: 'accountEvent' as const,
  uniqueColumns: [
    { slug: 'computed__company_domain', reference: 'domain' },
    { slug: 'computed__company_linkedin_url', reference: 'linkedinHandle' },
    { slug: 'computed__company_linkedin_url', reference: 'linkedinId' }
  ],
  timeColumnSlug: 'last_signal_date'
};

/** The signals among a workspace's models: the ones the app built, newest last. */
export function listSignalsIn(models: (SignalModel & { slug: string })[]): Signal[] {
  return models
    .filter((model) => model.slug.startsWith(signalModelPrefix) === true)
    .map((model) => readSignal(model))
    .filter((signal): signal is Signal => signal !== null);
}

function buildSignalSlug(kind: SignalKind): string {
  const kindSlug = kind.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
  return `${signalModelPrefix}${kindSlug}_${randomBytes(3).toString('hex')}`;
}

export function createSignalModels(api: Api, getNow: () => Date) {
  async function listSignals(): Promise<Signal[]> {
    const { models } = await api.storage.model.all();
    return listSignalsIn(models);
  }

  /**
   * The dataset of the workspace's Cargo Signals connector. Every workspace
   * starts with one, but it can be removed; Cargo runs it with no credentials,
   * so it is added back.
   */
  async function findSignalsDatasetUuid(): Promise<string> {
    const [{ connectors }, { datasets }] = await Promise.all([
      api.connection.connector.list({}),
      api.storage.dataset.all()
    ]);
    const connector = connectors.find((candidate) => candidate.integrationSlug === 'cargoSignals');
    if (connector === undefined) {
      const created = await api.connection.connector.create({
        name: 'Cargo Signals',
        slug: 'cargo_signals',
        integrationSlug: 'cargoSignals'
      });
      return created.dataset.uuid;
    }
    const dataset = datasets.find(
      (candidate) => candidate.kind === 'connector' && candidate.connectorUuid === connector.uuid
    );
    if (dataset === undefined) throw new RequestProblemError(missingConnectorMessage);
    return dataset.uuid;
  }

  async function buildConfig(draft: SignalDraft): Promise<Record<string, unknown>> {
    const now = getNow().getTime();
    const [organizationsModelUuid, contactsModelUuid] = await Promise.all([
      loadModelUuid(api, modelSlugs.organizations, now),
      loadModelUuid(api, modelSlugs.contacts, now)
    ]);
    return buildSignalConfig(draft, { organizationsModelUuid, contactsModelUuid });
  }

  async function createSignal(draft: SignalDraft): Promise<void> {
    const [datasetUuid, config] = await Promise.all([findSignalsDatasetUuid(), buildConfig(draft)]);
    const { model } = await api.storage.model.create({
      slug: buildSignalSlug(draft.kind),
      name: `${signalModelNamePrefix}${draft.name}`,
      description: `${signalKindInfo[draft.kind].description} Managed from Tiltly Settings.`,
      datasetUuid,
      extractorSlug: signalKindInfo[draft.kind].extractorSlug,
      config
    });
    await unifyAsAccountEvent(model);
    forgetModelUuids(api);
  }

  /** Adds the company columns a signal lacks, then unifies it on them. */
  async function unifyAsAccountEvent(model: {
    uuid: string;
    additionalColumns: AdditionalColumn[];
  }): Promise<void> {
    for (const column of companyColumns) {
      const isThere = model.additionalColumns.some((live) => live.slug === column.slug);
      if (isThere === false) await api.storage.column.create({ modelUuid: model.uuid, column });
    }
    await api.storage.model.update({ uuid: model.uuid, unification: accountEventUnification });
  }

  async function readOwnSignal(signalID: string) {
    const { model } = await api.storage.model.get(signalID);
    const signal = model.slug.startsWith(signalModelPrefix) === true ? readSignal(model) : null;
    if (signal === null) throw new RequestProblemError(notOursMessage);
    return { signal, model };
  }

  async function updateSignal(signalID: string, draft: SignalDraft): Promise<void> {
    const { signal: existing, model } = await readOwnSignal(signalID);
    if (existing.kind !== draft.kind) {
      throw new RequestProblemError(
        'A signal keeps its kind. Remove it and add a new one instead.'
      );
    }
    await api.storage.model.update({
      uuid: signalID,
      name: `${signalModelNamePrefix}${draft.name}`,
      config: await buildConfig(draft)
    });
    await unifyAsAccountEvent(model);
  }

  return {
    listSignals,
    saveSignal: async (draft: SignalDraft, signalID: string | null): Promise<Signal[]> => {
      if (signalID === null) await createSignal(draft);
      else await updateSignal(signalID, draft);
      return listSignals();
    },
    removeSignal: async (signalID: string): Promise<Signal[]> => {
      await readOwnSignal(signalID);
      await api.storage.model.remove(signalID);
      forgetModelUuids(api);
      return listSignals();
    }
  };
}
