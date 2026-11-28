import 'server-only';
import type { ImportedContact, ImportedOrganization } from '../../../../types';
import { describePartialImport, type ImportProgress, recentImports } from '../importProgress';
import { extractDomain } from '../mappers';
import {
  contactColumns,
  modelSlugs,
  organizationColumns,
  tables,
  watchlistColumns
} from '../queries/columns';
import { readText } from '../queries/rows';
import { buildModelUuidLoader, toCustomSlug } from './storage';
import type { LiveWriteDependencies, ModelSlug, RecordImports } from './writes.types';

const bulkSize = 500;

export function createRecordImports({
  api,
  runQuery,
  getNow
}: LiveWriteDependencies): RecordImports {
  const getModelUuid = buildModelUuidLoader(api, getNow);

  async function createChunk(
    slug: ModelSlug,
    chunk: Record<string, unknown>[]
  ): Promise<Record<string, unknown>[]> {
    const result = await api.storage.record.createBulk({
      modelUuid: await getModelUuid(slug),
      records: chunk.map((data) => ({ data }))
    });
    return result.records;
  }

  async function writeCustomValues(
    slug: ModelSlug,
    records: { id: string; data: Record<string, unknown> }[]
  ): Promise<void> {
    const filled = records.filter(
      (record) => record.id !== '' && Object.keys(record.data).length > 0
    );
    if (filled.length === 0) return;
    await api.storage.column.insertCustomValuesBulk({
      modelUuid: await getModelUuid(slug),
      records: filled.map(({ id, data }) => ({
        id,
        data: Object.fromEntries(
          Object.entries(data).map(([column, value]) => [toCustomSlug(column), value])
        )
      }))
    });
  }

  function buildOrganizationDetails(
    organization: ImportedOrganization,
    isMissingDetails: boolean
  ): Record<string, unknown> {
    return {
      ...(isMissingDetails === true
        ? {
            [organizationColumns.firstSeenAt]: getNow().toISOString(),
            [organizationColumns.location]: organization.location
          }
        : {}),
      ...(organization.importedScore !== null && {
        [organizationColumns.score]: organization.importedScore,
        [organizationColumns.scoreImportedAt]: getNow().toISOString()
      })
    };
  }

  async function importOrganizations(
    organizations: ImportedOrganization[],
    progress: ImportProgress
  ): Promise<Map<string, string>> {
    const now = getNow().getTime();
    const rows = await runQuery(
      `SELECT ${organizationColumns.id}, ${organizationColumns.website}, ${watchlistColumns.firstSeenAt} AS ${organizationColumns.firstSeenAt} FROM ${tables.watchlistOrganizations}`
    );
    const idsByDomain = new Map(recentImports.organizationIDs(now));
    const domainsMissingDetails = new Set<string>();
    for (const row of rows) {
      const domain = extractDomain(readText(row, organizationColumns.website));
      idsByDomain.set(domain, readText(row, organizationColumns.id));
      if (readText(row, organizationColumns.firstSeenAt) === '') domainsMissingDetails.add(domain);
    }
    await writeCustomValues(
      modelSlugs.organizations,
      organizations
        .filter((organization) => idsByDomain.has(organization.domain))
        .map((organization) => {
          const id = idsByDomain.get(organization.domain);
          return {
            id: id !== undefined ? id : '',
            data: buildOrganizationDetails(
              organization,
              domainsMissingDetails.has(organization.domain)
            )
          };
        })
    );
    const newOrganizations = organizations.filter(
      (organization) => idsByDomain.has(organization.domain) === false
    );
    progress.organizationTotal = newOrganizations.length;
    for (const chunk of splitIntoChunks(newOrganizations)) {
      const created = await createChunk(
        modelSlugs.organizations,
        chunk.map((organization) => ({
          [organizationColumns.name]: organization.name,
          [organizationColumns.website]: organization.domain,
          [organizationColumns.industry]: organization.industry,
          [organizationColumns.linkedinURL]: organization.linkedinURL,
          [organizationColumns.employeeCount]: organization.employeeCount
        }))
      );
      const details = created.map((record, index) => {
        const organization = chunk[index];
        return {
          id: readText(record, organizationColumns.id),
          domain: organization !== undefined ? organization.domain : '',
          organization
        };
      });
      for (const { domain, id } of details) idsByDomain.set(domain, id);
      recentImports.rememberOrganizations(details, now);
      await writeCustomValues(
        modelSlugs.organizations,
        details.map(({ id, organization }) => ({
          id,
          data: organization !== undefined ? buildOrganizationDetails(organization, true) : {}
        }))
      );
      progress.addedOrganizationCount += created.length;
    }
    return idsByDomain;
  }

  function buildContactScores(
    contacts: ImportedContact[],
    ids: string[]
  ): { id: string; data: Record<string, unknown> }[] {
    return contacts.map((contact, index) => ({
      id: ids[index] !== undefined ? ids[index] : '',
      data:
        contact.importedScore === null
          ? {}
          : {
              [contactColumns.leadScore]: contact.importedScore,
              [contactColumns.leadScoreImportedAt]: getNow().toISOString()
            }
    }));
  }

  async function importContacts(
    contacts: ImportedContact[],
    idsByDomain: Map<string, string>,
    progress: ImportProgress
  ): Promise<void> {
    const now = getNow().getTime();
    const knownEmails = new Set(recentImports.contactEmails(now));
    const idsByEmail = new Map<string, string>();
    for (const row of await runQuery(
      `SELECT ${contactColumns.id}, ${contactColumns.email} FROM ${tables.watchlistContacts}`
    )) {
      const email = readText(row, contactColumns.email).toLowerCase();
      knownEmails.add(email);
      idsByEmail.set(email, readText(row, contactColumns.id));
    }
    const knownContacts = contacts.filter((contact) => idsByEmail.has(contact.email));
    await writeCustomValues(
      modelSlugs.contacts,
      buildContactScores(
        knownContacts,
        knownContacts.map((contact) => {
          const id = idsByEmail.get(contact.email);
          return id !== undefined ? id : '';
        })
      )
    );
    const newContacts = contacts.filter(
      (contact) =>
        knownEmails.has(contact.email) === false && idsByDomain.has(contact.organizationDomain)
    );
    progress.contactTotal = newContacts.length;
    progress.skippedContactCount = contacts.length - newContacts.length;
    for (const chunk of splitIntoChunks(newContacts)) {
      const created = await createChunk(
        modelSlugs.contacts,
        chunk.map((contact) => ({
          [contactColumns.name]: contact.name,
          [contactColumns.email]: contact.email,
          [contactColumns.title]: contact.title,
          [contactColumns.linkedinURL]: contact.linkedinURL,
          [contactColumns.organizationID]: idsByDomain.get(contact.organizationDomain)
        }))
      );
      await writeCustomValues(
        modelSlugs.contacts,
        buildContactScores(
          chunk,
          created.map((record) => readText(record, contactColumns.id))
        )
      );
      recentImports.rememberContacts(
        chunk.map((contact) => contact.email),
        now
      );
      progress.addedContactCount += chunk.length;
    }
  }

  return {
    importRecords: async (recordImport) => {
      const progress: ImportProgress = {
        addedOrganizationCount: 0,
        organizationTotal: recordImport.organizations.length,
        addedContactCount: 0,
        contactTotal: recordImport.contacts.length,
        skippedContactCount: 0
      };
      try {
        const idsByDomain = await importOrganizations(recordImport.organizations, progress);
        await importContacts(recordImport.contacts, idsByDomain, progress);
      } catch (error) {
        if (progress.addedOrganizationCount === 0 && progress.addedContactCount === 0) throw error;
        throw new Error(describePartialImport(progress));
      }
      return {
        addedOrganizationCount: progress.addedOrganizationCount,
        addedContactCount: progress.addedContactCount,
        skippedContactCount: progress.skippedContactCount
      };
    }
  };
}

function splitIntoChunks<Item>(items: Item[]): Item[][] {
  const chunks: Item[][] = [];
  for (let start = 0; start < items.length; start += bulkSize) {
    chunks.push(items.slice(start, start + bulkSize));
  }
  return chunks;
}
