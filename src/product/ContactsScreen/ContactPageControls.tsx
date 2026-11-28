'use client';

import { useContactListNavigation } from '@/client/hooks';
import { tablePageSize } from '@/lib/tables';
import { PageControls } from '@/product/PageControls';
import type { ContactListSearch } from '@/types';

type ContactPageControlsProps = {
  search: ContactListSearch;
  totalCount: number;
};

export const ContactPageControls = ({ search, totalCount }: ContactPageControlsProps) => {
  const { showContacts } = useContactListNavigation();

  return (
    <PageControls
      pageNumber={search.pageNumber}
      pageSize={tablePageSize}
      totalCount={totalCount}
      onChange={(pageNumber) => showContacts({ ...search, pageNumber })}
    />
  );
};
