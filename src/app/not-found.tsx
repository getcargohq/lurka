import { AppShell } from '@/product/AppShell';
import { NotFoundMessage } from '@/product/NotFoundMessage';
import { PageFrame } from '@/product/PageFrame';

export default function NotFound() {
  return (
    <AppShell>
      <PageFrame section="Not found">
        <NotFoundMessage
          title="We could not find that page."
          description="The link may be old, or the page may have moved."
          backHref="/app"
          backLabel="Back to today's list"
        />
      </PageFrame>
    </AppShell>
  );
}
