'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { Tabs, TabsList, TabsTrigger } from '@cargo-ai/ui/primitives/tabs';
import { ArrowUpDownIcon, DownloadIcon } from 'lucide-react';
import { useState } from 'react';
import { checkHasSaidSomething } from '@/lib/board';
import { formatCount } from '@/lib/format';
import { appPostsPath } from '@/lib/routes';
import { PageFrame } from '@/product/PageFrame';
import { PeopleTable } from '@/product/PeopleTable';
import { PersonPanel } from '@/product/PersonPanel';
import type { BoardPerson, Breakdown, PostCard } from '@/types';
import { PostHeaderCard } from './PostHeaderCard';

type PostFilter = 'all' | 'said' | 'email';
type PostOrder = 'warmest' | 'latest';

type PostScreenProps = {
  post: PostCard;
  breakdown: Breakdown;
  peopleCount: number;
  engagedCount: number;
  people: BoardPerson[];
  judgedAt: string;
  now: number;
};

/** Rows shown before "Show all". */
const firstRows = 8;

/**
 * The first screen after sign-in: the post, then everyone on it who could buy, with what they
 * said, warmth, and how to reach them. Emails fill in as they are found.
 */
export const PostScreen = ({
  post,
  breakdown,
  peopleCount,
  engagedCount,
  people,
  judgedAt,
  now
}: PostScreenProps) => {
  const [filter, setFilter] = useState<PostFilter>('all');
  const [order, setOrder] = useState<PostOrder>('warmest');
  const [isExpanded, setIsExpanded] = useState(false);
  const [handle, setHandle] = useState<string | null>(null);
  const saidCount = people.filter((person) => checkHasSaidSomething(person, post.postID)).length;
  const emailCount = people.filter((person) => person.emailStatus === 'found').length;
  const filtered = people.filter((person) => {
    if (filter === 'said') return checkHasSaidSomething(person, post.postID);
    if (filter === 'email') return person.emailStatus === 'found';
    return true;
  });
  const ordered =
    order === 'warmest'
      ? filtered
      : [...filtered].sort((left, right) =>
          getLatestAt(right, post.postID).localeCompare(getLatestAt(left, post.postID))
        );
  const shown = isExpanded === true ? ordered : ordered.slice(0, firstRows);
  const selected = people.find((person) => person.handle === handle);

  return (
    <PageFrame section="Post" back={{ href: appPostsPath, label: 'Posts' }}>
      <PostHeaderCard
        post={post}
        breakdown={breakdown}
        peopleCount={peopleCount}
        engagedCount={engagedCount}
        judgedAt={judgedAt}
        now={now}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Tabs
          value={filter}
          onValueChange={(next) => setFilter(next === 'said' || next === 'email' ? next : 'all')}
        >
          <TabsList>
            <TabsTrigger value="all">
              All{' '}
              <span className="text-xs text-faint tabular-nums">{formatCount(people.length)}</span>
            </TabsTrigger>
            <TabsTrigger value="said">
              Said something{' '}
              <span className="text-xs text-faint tabular-nums">{formatCount(saidCount)}</span>
            </TabsTrigger>
            <TabsTrigger value="email">
              Has email{' '}
              <span className="text-xs text-faint tabular-nums">{formatCount(emailCount)}</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="ml-auto flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setOrder(order === 'warmest' ? 'latest' : 'warmest')}
            aria-label={`Sorted ${order === 'warmest' ? 'warmest first' : 'latest first'}. Change the order.`}
          >
            <ArrowUpDownIcon />
            {order === 'warmest' ? 'Warmest first' : 'Latest first'}
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href={`${appPostsPath}/${encodeURIComponent(post.postID)}/people.csv`} download>
              <DownloadIcon />
              Download CSV
            </a>
          </Button>
        </div>
      </div>
      <PeopleTable
        people={shown}
        postID={post.postID}
        selectedHandle={handle}
        onOpen={setHandle}
        now={now}
        emptyMessage={
          filter === 'email'
            ? 'No work email found yet. DM on X is the way to reach them.'
            : 'Nobody here yet.'
        }
        footer={
          isExpanded === false && ordered.length > firstRows ? (
            <Button
              variant="ghost"
              className="w-full rounded-none border-t"
              onClick={() => setIsExpanded(true)}
            >
              Show all {formatCount(ordered.length)}
            </Button>
          ) : null
        }
      />
      <PersonPanel
        person={selected !== undefined ? selected : null}
        now={now}
        onClose={() => setHandle(null)}
      />
    </PageFrame>
  );
};

function getLatestAt(person: BoardPerson, postID: string): string {
  const engagement = person.engagements.find((candidate) => candidate.postID === postID);
  return engagement !== undefined ? engagement.at : '';
}
