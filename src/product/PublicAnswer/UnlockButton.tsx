import { Button } from '@cargo-ai/ui/primitives/button';
import { ArrowRightIcon } from 'lucide-react';
import { formatCount } from '@/lib/format';
import { UnlockLink } from './UnlockLink';

/** The page's main action: sign in to see the buyers, led by how many there are. */
export const UnlockButton = ({ href, couldBuy }: { href: string; couldBuy: number }) => (
  <Button asChild size="lg" className="h-14 w-full gap-3 text-base">
    <UnlockLink href={href}>
      {couldBuy > 1 ? `See all ${formatCount(couldBuy)} buyers` : 'See who they are'}
      <ArrowRightIcon aria-hidden="true" />
    </UnlockLink>
  </Button>
);
