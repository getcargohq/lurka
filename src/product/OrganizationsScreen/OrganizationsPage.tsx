import { Suspense } from 'react';
import { readOrganizationListQuery } from '@/lib/organizationList';
import { readIndustryOptions } from '@/server/reads';
import type { SearchParams } from '@/types';
import { OrganizationCount } from './OrganizationCount';
import { OrganizationCountPlaceholder } from './OrganizationCountPlaceholder';
import { OrganizationListPlaceholder } from './OrganizationListPlaceholder';
import { OrganizationsPageFrame } from './OrganizationsPageFrame';
import { OrganizationTable } from './OrganizationTable';

type OrganizationsPageProps = {
  searchParams: Promise<SearchParams>;
};

export const OrganizationsPage = async ({ searchParams }: OrganizationsPageProps) => {
  const query = readOrganizationListQuery(await searchParams);

  return (
    <OrganizationsPageFrame
      query={query}
      industryOptions={readIndustryOptions()}
      count={
        <Suspense fallback={<OrganizationCountPlaceholder query={query} />}>
          <OrganizationCount query={query} />
        </Suspense>
      }
    >
      <Suspense fallback={<OrganizationListPlaceholder query={query} />}>
        <OrganizationTable query={query} />
      </Suspense>
    </OrganizationsPageFrame>
  );
};
