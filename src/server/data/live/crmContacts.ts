import 'server-only';
import type { Api } from '@cargo-ai/api';
import type { JudgedPerson } from '../../../types';

type CRMContactObject = {
  objectType: string;
  emailProperty: string;
  properties: (person: JudgedPerson) => Record<string, string>;
};

/**
 * Where a buyer goes in each CRM Cargo connects. The actions (`findRecords`, `insertRecord`)
 * and their payloads are the ones Tiltly uses for companies; the contact and lead fields are
 * the CRMs' standard ones and have not been run against a live CRM from this app yet.
 */
const contactObjects: Record<string, CRMContactObject> = {
  hubspot: {
    objectType: 'contacts',
    emailProperty: 'email',
    properties: (person) => ({
      firstname: splitName(person.name).firstName,
      lastname: splitName(person.name).lastName,
      jobtitle: person.title,
      company: person.company,
      website: person.website
    })
  },
  salesforce: {
    objectType: 'Lead',
    emailProperty: 'Email',
    properties: (person) => ({
      FirstName: splitName(person.name).firstName,
      LastName:
        splitName(person.name).lastName !== '' ? splitName(person.name).lastName : person.handle,
      Title: person.title,
      Company: person.company !== '' ? person.company : 'Unknown',
      Website: person.website
    })
  }
};

function splitName(name: string): { firstName: string; lastName: string } {
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) return { firstName: parts.length > 0 ? parts[0] : '', lastName: '' };
  return { firstName: parts[0], lastName: parts.slice(1).join(' ') };
}

export type CRMConnection = { integrationSlug: string; connectorUuid: string };

/** The workspace's CRM connector, HubSpot first, or null when none is connected. */
export async function findCRMConnection(api: Api): Promise<CRMConnection | null> {
  const { connectors } = await api.connection.connector.list({});
  for (const slug of Object.keys(contactObjects)) {
    const connector = connectors.find((candidate) => candidate.integrationSlug === slug);
    if (connector !== undefined) return { integrationSlug: slug, connectorUuid: connector.uuid };
  }
  return null;
}

async function runCRMAction(
  api: Api,
  connection: CRMConnection,
  actionSlug: string,
  data: Record<string, unknown>
): Promise<unknown[]> {
  const { run, runContext } = await api.orchestration.action.execute({
    action: {
      kind: 'connector',
      integrationSlug: connection.integrationSlug,
      connectorUuid: connection.connectorUuid,
      actionSlug
    },
    data,
    waitUntilFinished: true
  });
  if (run.status !== 'success') {
    throw new Error(
      `The CRM did not answer: ${run.errorMessage !== undefined && run.errorMessage !== null ? run.errorMessage : run.status}`
    );
  }
  const records = runContext !== undefined ? runContext.action : undefined;
  return Array.isArray(records) === true ? records : [];
}

/**
 * Adds buyers with a work email to the CRM, skipping anyone already there by email.
 * Answers how many were added.
 */
export async function sendBuyersToCRM(
  api: Api,
  connection: CRMConnection,
  people: JudgedPerson[]
): Promise<number> {
  const target = contactObjects[connection.integrationSlug];
  if (target === undefined) return 0;
  let added = 0;
  for (const person of people) {
    if (person.isBuyer === false || person.email === null) continue;
    const [existing] = await runCRMAction(api, connection, 'findRecords', {
      objectType: target.objectType,
      criterias: [{ propertyName: target.emailProperty, value: person.email }]
    });
    if (existing !== undefined) continue;
    const properties = { [target.emailProperty]: person.email, ...target.properties(person) };
    await runCRMAction(api, connection, 'insertRecord', {
      objectType: target.objectType,
      mappings: Object.entries(properties)
        .filter(([, value]) => value !== '')
        .map(([propertyName, value]) => ({ propertyName, value }))
    });
    added += 1;
  }
  return added;
}
