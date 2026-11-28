import 'server-only';
import type { Api } from '@cargo-ai/api';
import type {
  CRMCompany,
  CRMCompanyObject,
  CRMCompanyRequest,
  CRMConnector,
  CRMRecord,
  CRMUser
} from './crm.types';
import { findCRMConnector, listCRMUsers, parseOwnerNames } from './ownerNames';

export const noCRMMessage = 'No CRM is connected yet. Ask your admin to connect one.';
export const crmFailureMessage = 'We could not reach your CRM. Try again in a minute.';

const crmCompanyObjects: Record<string, CRMCompanyObject> = {
  hubspot: {
    objectType: 'companies',
    domainProperty: 'domain',
    nameProperty: 'name',
    ownerProperty: 'hubspot_owner_id'
  },
  salesforce: {
    objectType: 'Account',
    domainProperty: 'Website',
    nameProperty: 'Name',
    ownerProperty: 'OwnerId'
  }
};

const emailInLabelPattern = /\(([^()\s]+@[^()\s]+)\)\s*$/;

export function findOwnerIDByEmail(users: CRMUser[], email: string): string | null {
  const wantedEmail = email.trim().toLowerCase();
  if (wantedEmail === '') return null;
  const owner = users.find((user) => {
    const match = user.label.match(emailInLabelPattern);
    return match !== null && match[1] !== undefined && match[1].toLowerCase() === wantedEmail;
  });
  return owner !== undefined ? owner.value : null;
}

function readRecordText(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text === '' ? null : text;
}

function readRecordID(record: CRMRecord): string | null {
  return readRecordText(record.id !== undefined && record.id !== null ? record.id : record.Id);
}

function readRecordProperty(record: CRMRecord, property: string): string | null {
  const propertyValue = record.properties !== undefined ? record.properties[property] : undefined;
  return readRecordText(
    propertyValue !== undefined && propertyValue !== null ? propertyValue : record[property]
  );
}

export function createCRMCompanies(api: Api) {
  async function runCRMAction(
    connector: CRMConnector,
    actionSlug: string,
    data: Record<string, unknown>
  ): Promise<CRMRecord[]> {
    const { run, runContext } = await api.orchestration.action.execute({
      action: {
        kind: 'connector',
        integrationSlug: connector.integrationSlug,
        connectorUuid: connector.uuid,
        actionSlug
      },
      data,
      waitUntilFinished: true
    });
    if (run.status !== 'success') {
      console.error(
        `CRM ${actionSlug} failed: ${run.errorMessage !== undefined ? run.errorMessage : run.status}`
      );
      throw new Error(crmFailureMessage);
    }
    const records = runContext !== undefined ? runContext.action : undefined;
    return Array.isArray(records) === true ? records : [];
  }

  async function readRepEmail(): Promise<string> {
    const { user } = await api.userManagement.user.getCurrent();
    return user.email;
  }

  return {
    addCompany: async ({ name, domain }: CRMCompanyRequest): Promise<CRMCompany> => {
      const connector = await findCRMConnector(api);
      const companyObject =
        connector !== null ? crmCompanyObjects[connector.integrationSlug] : undefined;
      if (connector === null || companyObject === undefined) throw new Error(noCRMMessage);
      const [existing] = await runCRMAction(connector, 'findRecords', {
        objectType: companyObject.objectType,
        criterias: [{ propertyName: companyObject.domainProperty, value: domain }]
      });
      const [users, repEmail] = await Promise.all([
        listCRMUsers(api, connector.uuid),
        readRepEmail()
      ]);
      const ownerNames = parseOwnerNames(users);
      const existingID = existing !== undefined ? readRecordID(existing) : null;
      if (existing !== undefined && existingID !== null) {
        const ownerID = readRecordProperty(existing, companyObject.ownerProperty);
        const ownerName = ownerID !== null ? ownerNames.get(ownerID) : undefined;
        return {
          crmID: existingID,
          ownerID,
          ownerName: ownerName !== undefined ? ownerName : null
        };
      }
      const ownerID = findOwnerIDByEmail(users, repEmail);
      const mappings = [
        { propertyName: companyObject.nameProperty, value: name !== '' ? name : domain },
        { propertyName: companyObject.domainProperty, value: domain },
        ...(ownerID !== null ? [{ propertyName: companyObject.ownerProperty, value: ownerID }] : [])
      ];
      const [created] = await runCRMAction(connector, 'insertRecord', {
        objectType: companyObject.objectType,
        mappings
      });
      const createdID = created !== undefined ? readRecordID(created) : null;
      if (createdID === null) {
        console.error('CRM insertRecord returned no record id.');
        throw new Error(crmFailureMessage);
      }
      const ownerName = ownerID !== null ? ownerNames.get(ownerID) : undefined;
      return {
        crmID: createdID,
        ownerID,
        ownerName: ownerName !== undefined ? ownerName : null
      };
    }
  };
}
