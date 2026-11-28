import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { buildOrganizationListPath, readOrganizationListPath } from '@/lib/organizationList';
import type { OrganizationListPath, OrganizationListQuery } from '@/types';

export function useOrganizationListNavigation(query: OrganizationListQuery): {
  isPending: boolean;
  latestQuery: OrganizationListQuery;
  showQuery: (changes: Partial<OrganizationListQuery>) => void;
} {
  const router = useRouter();
  const [isPending, startNavigation] = useTransition();
  const [requestedPath, setRequestedPath] = useState<OrganizationListPath | null>(null);
  const latestQuery =
    isPending === true && requestedPath !== null ? readOrganizationListPath(requestedPath) : query;

  const showQuery = (changes: Partial<OrganizationListQuery>) => {
    const path = buildOrganizationListPath({ ...latestQuery, pageNumber: 1, ...changes });
    setRequestedPath(path);
    startNavigation(() => router.push(path, { scroll: false }));
  };

  return { isPending, latestQuery, showQuery };
}
