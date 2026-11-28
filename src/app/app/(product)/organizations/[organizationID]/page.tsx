import { OrganizationProfilePage } from '@/product/OrganizationScreen';

export default function OrganizationProfileRoute({
  params
}: PageProps<'/app/organizations/[organizationID]'>) {
  const organizationIDPromise = params.then(({ organizationID }) => organizationID);
  return <OrganizationProfilePage organizationIDPromise={organizationIDPromise} />;
}
