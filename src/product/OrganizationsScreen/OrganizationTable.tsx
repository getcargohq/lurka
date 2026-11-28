import { RedirectType, redirect } from 'next/navigation';
import { buildLastPagePath } from '@/lib/organizationList';
import { readOrganizationPage } from '@/server/reads';
import type { OrganizationListQuery } from '@/types';
import { OrganizationList } from './OrganizationList';

type OrganizationTableProps = {
  query: OrganizationListQuery;
};

export const OrganizationTable = async ({ query }: OrganizationTableProps) => {
  const page = await readOrganizationPage(query);
  const lastPagePath = buildLastPagePath(query, page.totalCount);
  if (lastPagePath !== null) redirect(lastPagePath, RedirectType.replace);
  return <OrganizationList page={page} query={query} />;
};
