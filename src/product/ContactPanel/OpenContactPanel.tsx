import { Button } from '@cargo-ai/ui/primitives/button';
import { SheetContent, SheetHeader, SheetTitle } from '@cargo-ai/ui/primitives/sheet';
import Link from 'next/link';
import { useRequest } from '@/client/hooks';
import { fetchContact } from '@/client/requests';
import { buildContactPath } from '@/lib/routes';
import { ContactProfile, ContactProfileSkeleton } from '@/product/ContactProfile';
import { RequestBoundary } from './RequestBoundary';

type OpenContactPanelProps = {
  contactID: string;
  onClose: () => void;
};

export const OpenContactPanel = ({ contactID, onClose }: OpenContactPanelProps) => {
  const detail = useRequest(() => fetchContact(contactID), `contact-${contactID}`);

  return (
    <SheetContent className="w-full overflow-y-auto sm:max-w-md">
      <SheetHeader className="border-b">
        <SheetTitle className="sr-only">Contact</SheetTitle>
        <Button asChild size="sm" variant="ghost" className="w-fit">
          <Link href={buildContactPath(contactID)} onClick={onClose}>
            Expand view
          </Link>
        </Button>
      </SheetHeader>
      <div className="px-4 pb-6">
        <RequestBoundary request={detail} skeleton={<ContactProfileSkeleton />}>
          {(loadedDetail) => <ContactProfile detail={loadedDetail} />}
        </RequestBoundary>
      </div>
    </SheetContent>
  );
};
