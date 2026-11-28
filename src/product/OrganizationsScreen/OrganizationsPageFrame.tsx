'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import type { ReactNode } from 'react';
import { useLinkedSearch, useOrganizationListNavigation } from '@/client/hooks';
import { organizationViews } from '@/lib/tables';
import { PageFrame } from '@/product/PageFrame';
import { SearchField } from '@/product/SearchField';
import { ViewTabs } from '@/product/ViewTabs';
import type { IndustryOption, OrganizationListQuery } from '@/types';
import { OrganizationFilters } from './OrganizationFilters';

type OrganizationsPageFrameProps = {
  query: OrganizationListQuery;
  industryOptions?: Promise<IndustryOption[]>;
  count: ReactNode;
  children: ReactNode;
};

export const OrganizationsPageFrame = ({
  query,
  industryOptions,
  count,
  children
}: OrganizationsPageFrameProps) => {
  const { isPending, latestQuery, showQuery } = useOrganizationListNavigation(query);
  const { search, setSearch } = useLinkedSearch(query.search, (nextSearch) =>
    showQuery({ search: nextSearch })
  );
  const isSavedView = query.view === 'saved';
  const title = isSavedView === true ? 'Saved' : 'Companies';

  return (
    <PageFrame
      section={title}
      heading={
        <>
          {title}
          {count}
        </>
      }
      description={
        isSavedView === true
          ? 'Companies you saved for later.'
          : 'Every company you are keeping an eye on.'
      }
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ViewTabs
            views={organizationViews}
            activeView={latestQuery.view}
            onChange={(view) => showQuery({ view })}
          />
          <SearchField value={search} placeholder="Search companies" onChange={setSearch} />
        </div>
        <OrganizationFilters
          values={latestQuery}
          industryOptions={industryOptions}
          onChange={showQuery}
        />
      </div>
      <div
        aria-busy={isPending}
        className={cn('transition-opacity', isPending === true ? 'opacity-60' : undefined)}
      >
        {children}
      </div>
    </PageFrame>
  );
};
