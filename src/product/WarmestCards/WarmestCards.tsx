'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { Item } from '@cargo-ai/ui/primitives/item';
import { getLatestSaid } from '@/lib/board';
import { getRoleGroupLabel } from '@/lib/roles';
import { PersonAvatar } from '@/product/PersonAvatar';
import { WarmthMeter } from '@/product/WarmthMeter';
import type { BoardPerson } from '@/types';

type WarmestCardsProps = {
  people: BoardPerson[];
  onOpen: (handle: string) => void;
};

/** The three warmest people right now, as cards, the first one outlined in pink. */
export const WarmestCards = ({ people, onOpen }: WarmestCardsProps) => (
  <section className="flex flex-col gap-2.5" aria-labelledby="warmest-heading">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 id="warmest-heading" className="text-sm font-semibold">
        Warmest right now
      </h2>
      <span className="text-xs text-muted-foreground">
        Replies and quotes count more than reposts; recent counts more.
      </span>
    </div>
    <ol className="grid gap-3 md:grid-cols-3">
      {people.slice(0, 3).map((person, index) => {
        const said = getLatestSaid(person, null);
        return (
          <li key={person.handle}>
            <Item
              asChild
              className={cn(
                'flex h-full w-full flex-col flex-nowrap items-stretch gap-3 rounded-2xl border bg-card p-4 text-left hover:bg-accent/50',
                index === 0 ? 'border-buyer-border' : 'border-border'
              )}
            >
              <button type="button" onClick={() => onOpen(person.handle)} aria-haspopup="dialog">
                <span className="flex items-center gap-2.5">
                  <PersonAvatar
                    name={person.name}
                    seed={person.handle}
                    picture={person.profileImageURL}
                    size="xl"
                  />
                  <span className="flex min-w-0 flex-col leading-snug">
                    <b className="truncate text-sm font-semibold">{person.name}</b>
                    <span className="truncate text-xs text-muted-foreground">
                      {person.title !== '' ? person.title : getRoleGroupLabel(person.role)}
                    </span>
                  </span>
                  <span
                    className={cn(
                      'ml-auto text-xs font-semibold tabular-nums',
                      index === 0 ? 'text-buyer-text' : 'text-faint'
                    )}
                  >
                    #{index + 1}
                  </span>
                </span>
                <span className="line-clamp-2 min-h-10 text-sm text-secondary-foreground">
                  {said !== '' ? `“${said}”` : 'Reposted without a comment'}
                </span>
                <WarmthMeter warmth={person.warmth} isWide />
              </button>
            </Item>
          </li>
        );
      })}
    </ol>
  </section>
);
