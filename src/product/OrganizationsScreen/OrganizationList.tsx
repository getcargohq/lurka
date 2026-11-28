'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { useEffect, useState } from 'react';
import { useOrganizationListNavigation } from '@/client/hooks';
import { useAppStore } from '@/client/store';
import {
  buildOrganizationListPath,
  describeEmptyOrganizationList,
  showPendingSaves
} from '@/lib/organizationList';
import { organizationColumns, tablePageSize } from '@/lib/tables';
import { ListTable } from '@/product/ListTable';
import { PageControls } from '@/product/PageControls';
import type { Organization, OrganizationListQuery, Page } from '@/types';
import { OrganizationRow } from './OrganizationRow';

type OrganizationListProps = {
  page: Page<Organization>;
  query: OrganizationListQuery;
};

export const OrganizationList = ({ page, query }: OrganizationListProps) => {
  const { isPending, showQuery } = useOrganizationListNavigation(query);
  const [items, setItems] = useState(page.items);
  const [shownPage, setShownPage] = useState(page);
  if (page !== shownPage) {
    setShownPage(page);
    setItems(page.items);
  }

  const rememberOrganizationPage = useAppStore((store) => store.rememberOrganizationPage);
  const pendingSaves = useAppStore((store) => store.pendingSaves);
  const shownItems =
    query.view === 'saved' ? showPendingSaves(items, pendingSaves, Date.now()) : items;

  useEffect(() => {
    const shownPage = items === page.items ? page : { ...page, items };
    rememberOrganizationPage(buildOrganizationListPath(query), shownPage);
  }, [page, items]);

  const replaceItem = (changed: Organization) =>
    setItems((current) =>
      current.map((item) => (item.organizationID === changed.organizationID ? changed : item))
    );

  return (
    <div
      aria-busy={isPending}
      className={cn('transition-opacity', isPending === true ? 'opacity-60' : undefined)}
    >
      <ListTable
        columns={organizationColumns}
        isEmpty={shownItems.length === 0}
        emptyMessage={describeEmptyOrganizationList(query)}
      >
        {shownItems.map((organization) => (
          <OrganizationRow
            key={organization.organizationID}
            organization={organization}
            onChange={replaceItem}
          />
        ))}
      </ListTable>
      <PageControls
        pageNumber={query.pageNumber}
        pageSize={tablePageSize}
        totalCount={page.totalCount}
        onChange={(pageNumber) => showQuery({ pageNumber })}
      />
    </div>
  );
};
