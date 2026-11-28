import { readContactListQuery } from '@/lib/routes';
import { ContactsPage } from '@/product/ContactsScreen';

export default function ContactsRoute({ searchParams }: PageProps<'/app/contacts'>) {
  return <ContactsPage queryPromise={searchParams.then(readContactListQuery)} />;
}
