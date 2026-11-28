import { NotFoundMessage } from '@/product/NotFoundMessage';
import { PageFrame } from '@/product/PageFrame';

export default function ContactNotFound() {
  return (
    <PageFrame section="Contacts">
      <NotFoundMessage
        title="We could not find that person."
        description="The link may be old, or the person may have been removed."
        backHref="/app/contacts"
        backLabel="Back to contacts"
      />
    </PageFrame>
  );
}
