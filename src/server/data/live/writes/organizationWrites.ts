import 'server-only';
import type { CompanyStateValues, Organization } from '../../../../types';
import { feedbackColumns, modelSlugs, tables } from '../queries/columns';
import { readText } from '../queries/rows';
import { quoteText } from '../queries/sql';
import { writeCompanyState } from './companyState';
import { buildModelUuidLoader } from './storage';
import type { LiveWriteDependencies, OrganizationWrites } from './writes.types';

export function createOrganizationWrites({
  api,
  runQuery,
  crmCompanies,
  findOrganization,
  getNow
}: LiveWriteDependencies): OrganizationWrites {
  const getModelUuid = buildModelUuidLoader(api, getNow);

  async function setOrganizationValues(
    organizationID: string,
    values: CompanyStateValues
  ): Promise<Organization | null> {
    const organization = await findOrganization(organizationID, values);
    if (organization === null) return null;
    await writeCompanyState({ api, runQuery, getModelUuid }, organizationID, values);
    return organization;
  }

  return {
    saveOrganization: (organizationID, shouldSave) =>
      setOrganizationValues(organizationID, { is_saved: shouldSave }),
    addOrganizationToCRM: async (organizationID) => {
      const organization = await findOrganization(organizationID);
      if (organization === null) return null;
      if (organization.isInCRM === true) return organization;
      const company = await crmCompanies.addCompany({
        name: organization.name,
        domain: organization.domain
      });
      return setOrganizationValues(organizationID, {
        is_in_crm: true,
        crm_id: company.crmID,
        ...(company.ownerID !== null ? { crm_owner_id: company.ownerID } : {}),
        ...(company.ownerName !== null && company.ownerName !== ''
          ? { crm_owner_name: company.ownerName }
          : {})
      });
    },
    recordFeedback: async (organizationID, isUseful) => {
      const modelUuid = await getModelUuid(modelSlugs.feedback);
      const existing = await runQuery(
        `SELECT ${feedbackColumns.id} FROM ${tables.feedback} WHERE ${feedbackColumns.organizationID} = ${quoteText(organizationID)} LIMIT 1`
      );
      const data = {
        [feedbackColumns.organizationID]: organizationID,
        [feedbackColumns.isUseful]: isUseful,
        [feedbackColumns.answeredAt]: getNow().toISOString()
      };
      const existingRow = existing[0];
      if (existingRow !== undefined) {
        await api.storage.record.update({
          modelUuid,
          id: readText(existingRow, feedbackColumns.id),
          data
        });
      } else {
        await api.storage.record.create({ modelUuid, data });
      }
      return isUseful;
    }
  };
}
