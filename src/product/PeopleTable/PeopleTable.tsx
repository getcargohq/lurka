'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { Item } from '@cargo-ai/ui/primitives/item';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { ChevronRightIcon, MailIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { getLatestSaid } from '@/lib/board';
import { describeAge } from '@/lib/format';
import { formatHandle, getHandlePlatform } from '@/lib/platform';
import { getRoleGroupLabel } from '@/lib/roles';
import { NetworkLogo } from '@/product/Brand';
import { PersonAvatar } from '@/product/PersonAvatar';
import { WarmthMeter } from '@/product/WarmthMeter';
import type { BoardPerson } from '@/types';

const COLUMNS = 'minmax(0, 1fr) 132px 112px 196px 20px';

const KIND_LABELS = {
  reply: 'Replied',
  quote: 'Quoted',
  repost: 'Reposted',
  reaction: 'Reacted',
  comment: 'Commented'
} as const;

type PeopleTableProps = {
  people: BoardPerson[];
  /** The post a table is about: what they said and when is read from that post. */
  postID: string | null;
  selectedHandle: string | null;
  onOpen: (handle: string) => void;
  now: number;
  emptyMessage: string;
  footer?: ReactNode;
  /**
   * The column headings stay pinned while the rows scroll: under the toolbar alone (People), or
   * under the post page's top bar and its toolbar.
   */
  pinnedUnder?: 'toolbar' | 'barAndToolbar';
};

const PINNED_TOPS = { toolbar: 'sticky top-12 z-20', barAndToolbar: 'sticky top-26 z-20' };

/**
 * People who could buy, one row each with aligned columns: who they are and what they said,
 * when they last engaged, warmth, and how to reach them. A row opens the person's panel.
 */
export const PeopleTable = ({
  people,
  postID,
  selectedHandle,
  onOpen,
  now,
  emptyMessage,
  footer,
  pinnedUnder
}: PeopleTableProps) => (
  <section className="overflow-clip rounded-2xl border bg-card" aria-label="People who could buy">
    <div
      aria-hidden="true"
      className={cn(
        'hidden h-9.5 items-center gap-5 border-b bg-card px-5 text-xs font-medium text-muted-foreground lg:grid',
        pinnedUnder !== undefined ? PINNED_TOPS[pinnedUnder] : null
      )}
      style={{ gridTemplateColumns: COLUMNS }}
    >
      <span>Person</span>
      <span>Last engaged</span>
      <span>Warmth</span>
      <span>Reach them</span>
      <span />
    </div>
    {people.length === 0 ? (
      <p className="p-6 text-sm text-muted-foreground">{emptyMessage}</p>
    ) : (
      <ul>
        {people.map((person) => (
          <li key={person.handle} className="border-b last:border-b-0">
            <PersonRow
              person={person}
              postID={postID}
              isSelected={person.handle === selectedHandle}
              onOpen={onOpen}
              now={now}
            />
          </li>
        ))}
      </ul>
    )}
    {footer}
  </section>
);

type PersonRowProps = {
  person: BoardPerson;
  postID: string | null;
  isSelected: boolean;
  onOpen: (handle: string) => void;
  now: number;
};

const PersonRow = ({ person, postID, isSelected, onOpen, now }: PersonRowProps) => {
  const said = getLatestSaid(person, postID);
  const engagement = person.engagements.find(
    (candidate) => postID === null || candidate.postID === postID
  );
  const meta = [
    person.title !== '' ? person.title : getRoleGroupLabel(person.role),
    person.company !== null ? person.company.name : ''
  ]
    .filter((part) => part !== '')
    .join(' · ');
  return (
    <Item
      asChild
      className={cn(
        'flex w-full flex-nowrap items-center gap-5 rounded-none px-5 py-3.5 text-left hover:bg-accent/50 lg:grid',
        isSelected === true ? 'border-l-2 border-l-foreground bg-accent pl-4.5' : null
      )}
    >
      <button
        type="button"
        onClick={() => onOpen(person.handle)}
        aria-haspopup="dialog"
        aria-current={isSelected === true ? 'true' : undefined}
        style={{ gridTemplateColumns: COLUMNS }}
      >
        <span className="flex min-w-0 flex-1 gap-3">
          <PersonAvatar
            name={person.name}
            seed={person.handle}
            picture={person.profileImageURL}
            size="lg"
          />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="flex min-w-0 items-center gap-1.5 text-sm">
              <b className="truncate font-semibold">{person.name}</b>
              <span className="truncate text-muted-foreground">{formatHandle(person.handle)}</span>
              {person.postIDs.length > 1 ? (
                <span className="inline-flex h-5 shrink-0 items-center rounded-md bg-muted px-1.5 text-xs font-medium text-secondary-foreground">
                  {person.postIDs.length} posts
                </span>
              ) : null}
            </span>
            {said !== '' ? (
              <span className="line-clamp-1 text-sm text-secondary-foreground">“{said}”</span>
            ) : (
              <span className="text-sm text-muted-foreground">
                {engagement !== undefined && engagement.kind === 'reaction'
                  ? 'Reacted without a comment'
                  : 'Reposted without a comment'}
              </span>
            )}
            <span className="truncate text-xs text-muted-foreground">{meta}</span>
          </span>
        </span>
        <span className="hidden flex-col gap-0.5 text-sm lg:flex">
          {engagement !== undefined ? (
            <>
              <span className="text-secondary-foreground">{KIND_LABELS[engagement.kind]}</span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {describeAge(engagement.at, now)}
              </span>
            </>
          ) : null}
        </span>
        <span className="shrink-0">
          <WarmthMeter warmth={person.warmth} />
        </span>
        <span className="hidden min-w-0 lg:block">
          <ReachThem person={person} />
        </span>
        <ChevronRightIcon className="hidden size-4 text-faint lg:block" aria-hidden="true" />
      </button>
    </Item>
  );
};

/** A work email when one was found, else a DM on X or a LinkedIn message. */
const ReachThem = ({ person }: { person: BoardPerson }) => {
  if (person.emailStatus === 'found') {
    return (
      <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-xs text-secondary-foreground">
        <MailIcon className="size-3.5 shrink-0 text-faint" aria-hidden="true" />
        <span className="truncate">{person.email}</span>
      </span>
    );
  }
  if (person.emailStatus === 'pending') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
        <Spinner className="size-3" />
        Finding email
      </span>
    );
  }
  const platform = getHandlePlatform(person.handle);
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-secondary-foreground">
      <NetworkLogo platform={platform} className="size-3 text-muted-foreground" />
      {platform === 'linkedin' ? 'Message on LinkedIn' : 'DM on X'}
    </span>
  );
};
