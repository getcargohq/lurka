import { ContactProfilePage } from '@/product/ContactScreen';

export default function ContactProfileRoute({ params }: PageProps<'/app/contacts/[contactID]'>) {
  const contactIDPromise = params.then(({ contactID }) => contactID);
  return <ContactProfilePage contactIDPromise={contactIDPromise} />;
}
