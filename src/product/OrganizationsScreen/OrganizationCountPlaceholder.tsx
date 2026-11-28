'use client';

import { useShownOrganizationPage } from '@/client/hooks';
import type { OrganizationListQuery } from '@/types';
import { OrganizationCountLabel } from './OrganizationCountLabel';

type OrganizationCountPlaceholderProps = {
  query: OrganizationListQuery;
};

export const OrganizationCountPlaceholder = ({ query }: OrganizationCountPlaceholderProps) => {
  const { shownPage } = useShownOrganizationPage(query);
  if (shownPage === undefined) return null;
  return <OrganizationCountLabel count={shownPage.totalCount} />;
};
