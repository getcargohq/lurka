'use client';

import { useSearchParams } from 'next/navigation';
import { useShownOrganizationPage } from '@/client/hooks';
import { readOrganizationListQuery } from '@/lib/organizationList';
import { OrganizationCountPlaceholder } from './OrganizationCountPlaceholder';
import { OrganizationListPlaceholder } from './OrganizationListPlaceholder';
import { OrganizationsPageFrame } from './OrganizationsPageFrame';
import { OrganizationsPageSkeleton } from './OrganizationsPageSkeleton';

export const OrganizationsPagePlaceholder = () => {
  const searchParams = useSearchParams();
  const query = readOrganizationListQuery(Object.fromEntries(searchParams));
  const { shownPage } = useShownOrganizationPage(query);
  if (shownPage === undefined) return <OrganizationsPageSkeleton />;

  return (
    <OrganizationsPageFrame query={query} count={<OrganizationCountPlaceholder query={query} />}>
      <OrganizationListPlaceholder query={query} />
    </OrganizationsPageFrame>
  );
};
