import { ContactProfileSkeleton } from '@/product/ContactProfile';
import { PageFrame } from '@/product/PageFrame';

export const ContactProfilePageSkeleton = () => (
  <PageFrame section="Contacts" back={{ href: '/app/contacts', label: 'Contacts' }}>
    <div className="max-w-2xl">
      <ContactProfileSkeleton />
    </div>
  </PageFrame>
);
