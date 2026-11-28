import { Suspense } from 'react';
import { ContactProfileSkeleton } from '@/product/ContactProfile';
import { PageFrame } from '@/product/PageFrame';
import { ContactProfileContent } from './ContactProfileContent';

type ContactProfilePageProps = {
  contactIDPromise: Promise<string>;
};

export const ContactProfilePage = ({ contactIDPromise }: ContactProfilePageProps) => (
  <PageFrame section="Contacts" back={{ href: '/app/contacts', label: 'Contacts' }}>
    <div className="max-w-2xl animate-in fade-in">
      <Suspense fallback={<ContactProfileSkeleton />}>
        <ContactProfileContent contactIDPromise={contactIDPromise} />
      </Suspense>
    </div>
  </PageFrame>
);
