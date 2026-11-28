import { readOrganizationPage } from '@/server/reads';
import type { OrganizationListQuery } from '@/types';
import { OrganizationCountLabel } from './OrganizationCountLabel';

type OrganizationCountProps = {
  query: OrganizationListQuery;
};

export const OrganizationCount = async ({ query }: OrganizationCountProps) => {
  const page = await readOrganizationPage(query);
  return <OrganizationCountLabel count={page.totalCount} />;
};
