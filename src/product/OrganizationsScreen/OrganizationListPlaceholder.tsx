'use client';

import { useShownOrganizationPage } from '@/client/hooks';
import { organizationCellWidths, organizationColumns } from '@/lib/tables';
import { TableSkeleton } from '@/product/ListTable';
import type { OrganizationListQuery } from '@/types';
import { OrganizationList } from './OrganizationList';

type OrganizationListPlaceholderProps = {
  query: OrganizationListQuery;
};

export const OrganizationListPlaceholder = ({ query }: OrganizationListPlaceholderProps) => {
  const { shownPage } = useShownOrganizationPage(query);
  if (shownPage === undefined) {
    return <TableSkeleton columns={organizationColumns} cellWidths={organizationCellWidths} />;
  }
  return (
    <div aria-busy="true" className="pointer-events-none opacity-60">
      <OrganizationList page={shownPage} query={query} />
    </div>
  );
};
