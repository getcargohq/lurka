'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { useRouter } from 'next/navigation';
import { type ReactNode, use, useEffect, useOptimistic, useState, useTransition } from 'react';
import { ContactListNavigationContext } from '@/client/contexts';
import { useDebouncedValue } from '@/client/hooks';
import { buildContactsPath } from '@/lib/routes';
import { contactViews } from '@/lib/tables';
import { SearchField } from '@/product/SearchField';
import { ViewTabs } from '@/product/ViewTabs';
import type { ContactListQuery, ContactListSearch } from '@/types';

type ContactListViewProps = {
  queryPromise: Promise<ContactListQuery>;
  children: ReactNode;
};

export const ContactListView = ({ queryPromise, children }: ContactListViewProps) => {
  const query = use(queryPromise);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [shownView, showView] = useOptimistic(query.view);
  const [search, setSearch] = useState(query.search);
  const { debouncedValue } = useDebouncedValue(search);

  const showContacts = (nextSearch: ContactListSearch) =>
    startTransition(() => {
      showView(nextSearch.view);
      router.replace(buildContactsPath(nextSearch), { scroll: false });
    });

  useEffect(() => {
    if (debouncedValue === query.search) return;
    showContacts({ view: query.view, search: debouncedValue, pageNumber: 1 });
  }, [debouncedValue]);

  return (
    <ContactListNavigationContext value={{ showContacts }}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <ViewTabs
          views={contactViews}
          activeView={shownView}
          onChange={(view) => showContacts({ view, search: query.search, pageNumber: 1 })}
        />
        <SearchField value={search} placeholder="Search people" onChange={setSearch} />
      </div>
      <div className={cn('transition-opacity', isPending === true && 'opacity-60')}>{children}</div>
    </ContactListNavigationContext>
  );
};
