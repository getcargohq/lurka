import { readCRMName, readOrganizationDetail } from '@/server/reads';
import { OrganizationActions } from './OrganizationActions';

type OrganizationHeaderActionsProps = {
  organizationIDPromise: Promise<string>;
};

export const OrganizationHeaderActions = async ({
  organizationIDPromise
}: OrganizationHeaderActionsProps) => {
  const [{ organization }, crmName] = await Promise.all([
    readOrganizationDetail(organizationIDPromise),
    readCRMName()
  ]);
  return <OrganizationActions initialOrganization={organization} crmName={crmName} />;
};
