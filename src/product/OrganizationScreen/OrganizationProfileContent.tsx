import { readCRMName, readOrganizationDetail } from '@/server/reads';
import { OrganizationProfile } from './OrganizationProfile';

type OrganizationProfileContentProps = {
  organizationIDPromise: Promise<string>;
};

export const OrganizationProfileContent = async ({
  organizationIDPromise
}: OrganizationProfileContentProps) => {
  const [detail, crmName] = await Promise.all([
    readOrganizationDetail(organizationIDPromise),
    readCRMName()
  ]);
  return <OrganizationProfile detail={detail} crmName={crmName} />;
};
