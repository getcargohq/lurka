import { NotFoundMessage } from '@/product/NotFoundMessage';
import { PageFrame } from '@/product/PageFrame';

export default function OrganizationNotFound() {
  return (
    <PageFrame section="Companies">
      <NotFoundMessage
        title="We could not find that company."
        description="The link may be old, or the company may have been removed."
        backHref="/app/organizations"
        backLabel="Back to companies"
      />
    </PageFrame>
  );
}
