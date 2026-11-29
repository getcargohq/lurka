'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@cargo-ai/ui/primitives/select';
import { Tabs, TabsList, TabsTrigger } from '@cargo-ai/ui/primitives/tabs';
import { DownloadIcon, Loader2Icon } from 'lucide-react';
import { useState } from 'react';
import { checkHasSaidSomething, checkMatchesSearch } from '@/lib/board';
import { formatCount, summarizePostText } from '@/lib/format';
import { appPostsPath, buildPeoplePath, parsePeopleView } from '@/lib/routes';
import { AutoRefresh } from '@/product/AutoRefresh';
import { CompanyList } from '@/product/CompanyList';
import { PageFrame } from '@/product/PageFrame';
import { PeopleTable } from '@/product/PeopleTable';
import { PersonPanel } from '@/product/PersonPanel';
import { SearchField } from '@/product/SearchField';
import { StatsCard } from '@/product/StatsCard';
import { WarmestCards } from '@/product/WarmestCards';
import type { Board, PeopleView, ReadPost } from '@/types';

/** How often the page checks again while a new post's people are still being saved. */
const savingRefreshMilliseconds = 4000;

type PeopleScreenProps = {
  board: Board;
  posts: ReadPost[];
  initialPostID: string | null;
  initialView: PeopleView;
  initialQuery: string;
  initialHandle: string | null;
  now: number;
};

/**
 * Everyone who could buy across the posts checked: the figures, the three warmest, then the
 * people warmest first, by what they said, or by company. Tab, search and the open person
 * stay in the address, so a link opens the same view.
 */
export const PeopleScreen = ({
  board,
  posts,
  initialPostID,
  initialView,
  initialQuery,
  initialHandle,
  now
}: PeopleScreenProps) => {
  const [view, setView] = useState<PeopleView>(initialView);
  const [query, setQuery] = useState(initialQuery);
  const [handle, setHandle] = useState<string | null>(initialHandle);
  const [postID, setPostID] = useState<string | null>(initialPostID);
  const isSaving =
    postID !== null
      ? board.savingPostIDs.includes(postID) === true
      : board.savingPostIDs.length > 0;
  const postCount = posts.length;

  const update = (
    nextView: PeopleView,
    nextQuery: string,
    nextHandle: string | null,
    nextPostID: string | null = postID
  ) => {
    setView(nextView);
    setQuery(nextQuery);
    setHandle(nextHandle);
    setPostID(nextPostID);
    window.history.replaceState(
      null,
      '',
      buildPeoplePath(nextView, nextQuery, nextHandle, nextPostID)
    );
  };

  const isOnPost = (person: Board['people'][number]) =>
    postID === null || person.postIDs.includes(postID) === true;
  const matching = board.people.filter(
    (person) => isOnPost(person) === true && checkMatchesSearch(person, query) === true
  );
  const shown =
    view === 'said' ? matching.filter((person) => checkHasSaidSomething(person, postID)) : matching;
  const companies = board.companies
    .map((company) => ({ ...company, people: company.people.filter(isOnPost) }))
    .filter((company) =>
      company.people.some((person) => checkMatchesSearch(person, query) === true)
    );
  const selected = board.people.find((person) => person.handle === handle);
  const { stats } = board;

  return (
    <PageFrame
      section="People"
      title="People"
      count={stats.couldBuy}
      description={`Everyone who could buy, across the ${formatCount(postCount)} ${postCount === 1 ? 'post' : 'posts'} you checked.`}
      actions={
        <Button asChild variant="outline">
          <a
            href={
              postID !== null
                ? `${appPostsPath}/${encodeURIComponent(postID)}/people.csv`
                : '/app/people/people.csv'
            }
            download
          >
            <DownloadIcon />
            Download CSV
          </a>
        </Button>
      }
    >
      <StatsCard
        stats={[
          { label: 'Could buy', value: formatCount(stats.couldBuy), isBuyer: true },
          { label: 'Came back to 2+ posts', value: formatCount(stats.cameBack) },
          { label: 'Companies named', value: formatCount(stats.companiesNamed) },
          { label: 'Work emails', value: formatCount(stats.workEmails) }
        ]}
      />
      {view !== 'company' && query === '' && board.people.length > 0 ? (
        <WarmestCards
          people={board.people.filter(isOnPost)}
          onOpen={(next) => update(view, query, next)}
        />
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={view} onValueChange={(next) => update(parsePeopleView(next), query, handle)}>
          <TabsList>
            <TabsTrigger value="warmest">Warmest</TabsTrigger>
            <TabsTrigger value="said">Said something</TabsTrigger>
            <TabsTrigger value="company">By company</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {postCount > 1 ? (
            <Select
              value={postID !== null ? postID : 'all'}
              onValueChange={(next) => update(view, query, handle, next === 'all' ? null : next)}
            >
              <SelectTrigger className="w-64" aria-label="Post">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All posts</SelectItem>
                {posts.map((entry) => (
                  <SelectItem key={entry.post.postID} value={entry.post.postID}>
                    {summarizePostText(entry.post.text, 40)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
          <SearchField
            value={query}
            placeholder="Search name, handle, bio"
            onChange={(next) => update(view, next, handle)}
          />
        </div>
      </div>
      {isSaving === true ? (
        <p className="flex items-center gap-2 rounded-xl border bg-card px-4 py-3 text-sm text-secondary-foreground">
          <Loader2Icon className="size-4 shrink-0 animate-spin" aria-hidden="true" />
          {postID !== null
            ? 'Saving this post’s people to your workspace. They show here in under a minute.'
            : 'Saving the people of a new post to your workspace. They show here in under a minute.'}
          <AutoRefresh everyMilliseconds={savingRefreshMilliseconds} />
        </p>
      ) : null}
      {view === 'company' ? (
        <CompanyList
          companies={companies}
          withoutCompanyCount={
            postID === null
              ? board.withoutCompanyCount
              : board.people.filter(
                  (person) => isOnPost(person) === true && person.company === null
                ).length
          }
          onOpenPerson={(next) => update(view, query, next)}
          onSeeAll={(company) => update('warmest', company.name, null)}
        />
      ) : (
        <PeopleTable
          people={shown}
          postID={postID}
          selectedHandle={handle}
          onOpen={(next) => update(view, query, next)}
          now={now}
          emptyMessage={
            query !== ''
              ? `Nobody matches “${query}”.`
              : 'Nobody who could buy yet. Check a post to fill this in.'
          }
        />
      )}
      <PersonPanel
        person={selected !== undefined ? selected : null}
        now={now}
        onClose={() => update(view, query, null)}
      />
    </PageFrame>
  );
};
