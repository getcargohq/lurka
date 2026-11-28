import { contactColumns } from '@/lib/tables';
import { ListTable } from '@/product/ListTable';
import { readContactPage } from '@/server/reads';
import type { ContactListQuery } from '@/types';
import { ContactPageControls } from './ContactPageControls';
import { ContactRow } from './ContactRow';

type ContactTableProps = {
  queryPromise: Promise<ContactListQuery>;
};

export const ContactTable = async ({ queryPromise }: ContactTableProps) => {
  const [{ view, search, pageNumber }, page] = await Promise.all([
    queryPromise,
    readContactPage(queryPromise)
  ]);

  return (
    <div className="animate-in fade-in">
      <ListTable
        columns={contactColumns}
        isEmpty={page.items.length === 0}
        emptyMessage="No people match that search."
      >
        {page.items.map((contact) => (
          <ContactRow key={contact.contactID} contact={contact} />
        ))}
      </ListTable>
      <ContactPageControls search={{ view, search, pageNumber }} totalCount={page.totalCount} />
    </div>
  );
};
