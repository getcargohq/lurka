import { describeOrganizationFacts } from '@/lib/format';
import { readOrganizationDetail } from '@/server/reads';

type OrganizationFactsProps = {
  organizationIDPromise: Promise<string>;
};

export const OrganizationFacts = async ({ organizationIDPromise }: OrganizationFactsProps) => {
  const { organization } = await readOrganizationDetail(organizationIDPromise);
  return describeOrganizationFacts(organization);
};
