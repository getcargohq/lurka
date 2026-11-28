import { Button } from '@cargo-ai/ui/primitives/button';
import Link from 'next/link';
import { FullPageMessage } from '@/product/FullPageMessage';

export default function NotFound() {
  return (
    <FullPageMessage
      title="We could not find that page."
      description="The link may be old, or the page may have moved."
      action={
        <Button asChild size="sm">
          <Link href="/">Back to Realreach</Link>
        </Button>
      }
    />
  );
}
