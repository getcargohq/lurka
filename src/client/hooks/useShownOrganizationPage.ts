import { buildOrganizationListPath } from '@/lib/organizationList';
import type { Organization, OrganizationListQuery, Page } from '@/types';
import { useAppStore } from '../store';

export function useShownOrganizationPage(query: OrganizationListQuery): {
  shownPage: Page<Organization> | undefined;
} {
  const shownPage = useAppStore(
    (store) => store.shownOrganizationPages[buildOrganizationListPath(query)]
  );
  return { shownPage };
}
