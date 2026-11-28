import { EntityAvatar } from '@/product/EntityAvatar';
import { readOrganizationDetail } from '@/server/reads';

type OrganizationHeadingProps = {
  organizationIDPromise: Promise<string>;
};

export const OrganizationHeading = async ({ organizationIDPromise }: OrganizationHeadingProps) => {
  const { organization } = await readOrganizationDetail(organizationIDPromise);
  return (
    <span className="flex items-center gap-3">
      <EntityAvatar name={organization.name} kind="organization" />
      {organization.name}
    </span>
  );
};
