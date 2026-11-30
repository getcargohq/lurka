import { Button } from '@cargo-ai/ui/primitives/button';
import { ArrowRightIcon } from 'lucide-react';
import { UnlockLink } from './UnlockLink';

/** The page's main action: sign in, free, to see who the buyers are. */
export const UnlockButton = ({ href }: { href: string }) => (
  <Button asChild size="lg" className="h-14 w-full gap-3 text-base">
    <UnlockLink href={href}>
      See who they are, free
      <ArrowRightIcon aria-hidden="true" />
    </UnlockLink>
  </Button>
);
