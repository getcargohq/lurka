'use client';

import { Item } from '@cargo-ai/ui/primitives/item';
import { getLatestSaid } from '@/lib/board';
import { getRoleGroupLabel } from '@/lib/roles';
import { PersonAvatar } from '@/product/PersonAvatar';
import { WarmthMeter } from '@/product/WarmthMeter';
import { Window } from '@/product/Window';
import type { BoardPerson } from '@/types';

type WarmestCardsProps = {
  people: BoardPerson[];
  onOpen: (handle: string) => void;
};

/** The three warmest people right now, one window each, ranked, the first one's bar in pink. */
export const WarmestCards = ({ people, onOpen }: WarmestCardsProps) => (
  <section className="flex flex-col gap-2.5" aria-labelledby="warmest-heading">
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <h2 id="warmest-heading" className="text-base font-semibold">
        Warmest right now
      </h2>
      <span className="text-xs text-muted-foreground">
        Replies and quotes count more than reposts; recent counts more.
      </span>
    </div>
    <ol className="grid gap-3 md:grid-cols-3 md:gap-4">
      {people.slice(0, 3).map((person, index) => {
        const said = getLatestSaid(person, null);
        return (
          <li key={person.handle} className="flex">
            <Window
              label={`#${index + 1}`}
              tone={index === 0 ? 'buyer' : 'ink'}
              className="flex w-full flex-col"
              bodyClassName="flex flex-1 p-0 font-sans text-sm"
            >
              <Item
                asChild
                className="flex w-full flex-col flex-nowrap items-stretch gap-3 rounded-none border-0 p-4 text-left hover:bg-accent/50"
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
                  </span>
                  <span className="line-clamp-2 min-h-10 text-sm text-secondary-foreground">
                    {said !== '' ? `“${said}”` : 'Reposted without a comment'}
                  </span>
                  <WarmthMeter warmth={person.warmth} isWide />
                </button>
              </Item>
            </Window>
          </li>
        );
      })}
    </ol>
  </section>
);
