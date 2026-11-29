import { Button } from '@cargo-ai/ui/primitives/button';
import { ArrowRightIcon } from 'lucide-react';
import { formatCount } from '@/lib/format';
import { UnlockLink } from './UnlockLink';

const teaserFaces = ['bg-buyer', 'bg-buyer/70', 'bg-buyer/45'];

/**
 * The page's main action: sign in to see the buyers. Blurred faces hint at the people waiting
 * behind it, and the count says how many.
 */
export const UnlockButton = ({ href, couldBuy }: { href: string; couldBuy: number }) => (
  <Button asChild size="lg" className="h-14 w-full gap-3 text-base">
    <UnlockLink href={href}>
      {couldBuy > 0 ? (
        <span className="flex -space-x-2" aria-hidden="true">
          {teaserFaces.map((face) => (
            <span
              key={face}
              className={`size-6 rounded-full ring-2 ring-primary blur-xs ${face}`}
            />
          ))}
        </span>
      ) : null}
      {couldBuy > 1 ? `See all ${formatCount(couldBuy)} buyers` : 'See who they are'}
      <ArrowRightIcon aria-hidden="true" />
    </UnlockLink>
  </Button>
);
