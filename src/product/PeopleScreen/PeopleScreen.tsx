'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { Tabs, TabsList, TabsTrigger } from '@cargo-ai/ui/primitives/tabs';
import { DownloadIcon } from 'lucide-react';
import { useState } from 'react';
import { checkHasSaidSomething, checkMatchesSearch } from '@/lib/board';
import { formatCount } from '@/lib/format';
import { buildPeoplePath, type PeopleView, parsePeopleView } from '@/lib/routes';
import { CompanyList } from '@/product/CompanyList';
import { PageFrame } from '@/product/PageFrame';
import { PeopleTable } from '@/product/PeopleTable';
import { PersonPanel } from '@/product/PersonPanel';
import { SearchField } from '@/product/SearchField';
import { StatsCard } from '@/product/StatsCard';
import { WarmestCards } from '@/product/WarmestCards';
import type { Board } from '@/types';

type PeopleScreenProps = {
  board: Board;
  postCount: number;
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
  postCount,
  initialView,
  initialQuery,
  initialHandle,
  now
}: PeopleScreenProps) => {
  const [view, setView] = useState<PeopleView>(initialView);
  const [query, setQuery] = useState(initialQuery);
  const [handle, setHandle] = useState<string | null>(initialHandle);

  const update = (nextView: PeopleView, nextQuery: string, nextHandle: string | null) => {
    setView(nextView);
    setQuery(nextQuery);
    setHandle(nextHandle);
    window.history.replaceState(null, '', buildPeoplePath(nextView, nextQuery, nextHandle));
  };

  const matching = board.people.filter((person) => checkMatchesSearch(person, query));
  const shown =
    view === 'said' ? matching.filter((person) => checkHasSaidSomething(person, null)) : matching;
  const companies = board.companies.filter((company) =>
    company.people.some((person) => checkMatchesSearch(person, query))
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
          <a href="/app/people/people.csv" download>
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
        <WarmestCards people={board.people} onOpen={(next) => update(view, query, next)} />
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={view} onValueChange={(next) => update(parsePeopleView(next), query, handle)}>
          <TabsList>
            <TabsTrigger value="warmest">Warmest</TabsTrigger>
            <TabsTrigger value="said">Said something</TabsTrigger>
            <TabsTrigger value="company">By company</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="ml-auto">
          <SearchField
            value={query}
            placeholder="Search name, handle, bio"
            onChange={(next) => update(view, next, handle)}
          />
        </div>
      </div>
      {view === 'company' ? (
        <CompanyList
          companies={companies}
          withoutCompanyCount={board.withoutCompanyCount}
          onOpenPerson={(next) => update(view, query, next)}
          onSeeAll={(company) => update('warmest', company.name, null)}
        />
      ) : (
        <PeopleTable
          people={shown}
          postID={null}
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
