import { ContactProfile } from '@/product/ContactProfile';
import { readContactDetail } from '@/server/reads';

type ContactProfileContentProps = {
  contactIDPromise: Promise<string>;
};

export const ContactProfileContent = async ({ contactIDPromise }: ContactProfileContentProps) => (
  <ContactProfile detail={await readContactDetail(contactIDPromise)} />
);
