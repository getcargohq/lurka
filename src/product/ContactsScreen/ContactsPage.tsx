import { Suspense } from 'react';
import { contactsPageDescription } from '@/lib/copy';
import { contactCellWidths, contactColumns } from '@/lib/tables';
import { ContactPanel } from '@/product/ContactPanel';
import { TableSkeleton } from '@/product/ListTable';
import { PageFrame } from '@/product/PageFrame';
import type { ContactListQuery } from '@/types';
import { ContactCount } from './ContactCount';
import { ContactListSkeleton } from './ContactListSkeleton';
import { ContactListView } from './ContactListView';
import { ContactTable } from './ContactTable';

type ContactsPageProps = {
  queryPromise: Promise<ContactListQuery>;
};

export const ContactsPage = ({ queryPromise }: ContactsPageProps) => (
  <PageFrame
    section="Contacts"
    heading={
      <>
        Contacts
        <Suspense fallback={null}>
          <ContactCount queryPromise={queryPromise} />
        </Suspense>
      </>
    }
    description={contactsPageDescription}
  >
    <Suspense fallback={<ContactListSkeleton />}>
      <ContactListView queryPromise={queryPromise}>
        <Suspense
          fallback={<TableSkeleton columns={contactColumns} cellWidths={contactCellWidths} />}
        >
          <ContactTable queryPromise={queryPromise} />
        </Suspense>
      </ContactListView>
    </Suspense>
    <ContactPanel />
  </PageFrame>
);
