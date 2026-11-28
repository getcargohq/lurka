import { contactsPageDescription } from '@/lib/copy';
import { PageFrame } from '@/product/PageFrame';
import { ContactListSkeleton } from './ContactListSkeleton';

export const ContactsPageSkeleton = () => (
  <PageFrame section="Contacts" heading="Contacts" description={contactsPageDescription}>
    <ContactListSkeleton />
  </PageFrame>
);
