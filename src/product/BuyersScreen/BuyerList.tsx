'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { Button } from '@cargo-ai/ui/primitives/button';
import { Input } from '@cargo-ai/ui/primitives/input';
import { Tabs, TabsList, TabsTrigger } from '@cargo-ai/ui/primitives/tabs';
import { Search } from 'lucide-react';
import type { BuyerScope } from '@/lib/buyerList';
import { formatCount, formatPercent, summarizePostText } from '@/lib/format';
import { describeEngagements, describeFit } from '@/lib/summary';
import type { JudgedPerson, PostAnalysis } from '@/types';
import { ExportButton } from './ExportButton';

type BuyerListProps = {
  analysis: PostAnalysis;
  people: JudgedPerson[];
  scope: BuyerScope;
  scopeCounts: Record<BuyerScope, number>;
  selectedIndex: number;
  query: string;
  onScope: (scope: BuyerScope) => void;
  onQuery: (query: string) => void;
  onPick: (index: number) => void;
};

const scopeLabels: Record<BuyerScope, string> = {
  buyers: 'Could buy',
  all: 'All',
  setAside: 'Set aside'
};

const scopes: BuyerScope[] = ['buyers', 'all', 'setAside'];

/** The middle pane, as Olna's Review list: the post, search, three tabs, one row per person. */
export const BuyerList = ({
  analysis,
  people,
  scope,
  scopeCounts,
  selectedIndex,
  query,
  onScope,
  onQuery,
  onPick
}: BuyerListProps) => (
  <aside className="flex min-h-0 flex-col border-b md:w-96 md:shrink-0 md:border-r md:border-b-0">
    <div className="px-5 pt-6 pb-3">
      <div className="flex items-start justify-between gap-2">
        <h1 className="min-w-0 text-lg leading-snug font-semibold">
          {summarizePostText(analysis.post.text, 70)}
        </h1>
        <ExportButton analysis={analysis} />
      </div>
      <p className="text-xs text-muted-foreground">
        {formatCount(analysis.counts.people)} engaged ·{' '}
        <b className="font-semibold text-foreground">
          {formatCount(analysis.buyerCount)} could buy
        </b>
      </p>
      <div className="relative mt-3">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          placeholder="Search people"
          aria-label="Search people"
          className="h-8 pl-8 text-sm"
          onChange={(event) => onQuery(event.target.value)}
        />
      </div>
      <Tabs
        className="mt-2"
        value={scope}
        onValueChange={(value) => onScope(value as BuyerScope)}
      >
        <TabsList className="grid w-full grid-cols-3">
          {scopes.map((value) => (
            <TabsTrigger key={value} value={value} className="text-xs">
              {scopeLabels[value]} · {formatCount(scopeCounts[value])}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
    <div className="min-h-0 flex-1 overflow-auto px-2 pb-4">
      {people.length === 0 ? (
        <p className="px-3 py-6 text-sm text-muted-foreground">Nobody here.</p>
      ) : null}
      {people.map((person, index) => (
        <Button
          key={person.handle}
          variant="ghost"
          data-selected={index === selectedIndex}
          onClick={() => onPick(index)}
          className={cn(
            'mb-0.5 flex h-auto w-full flex-col items-start gap-0.5 rounded-lg px-3 py-2 text-left font-normal whitespace-normal',
            index === selectedIndex ? 'bg-accent' : ''
          )}
        >
          <span className="flex w-full items-center gap-2">
            <b className="min-w-0 flex-1 truncate font-medium">{person.name}</b>
            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {formatPercent(person.judgement.buyerScore)}
            </span>
          </span>
          <span className="w-full truncate text-xs text-muted-foreground">
            {describeFit(person)}
          </span>
          <span className="text-xs text-muted-foreground">
            {describeEngagements(person.engagements)}
          </span>
        </Button>
      ))}
    </div>
  </aside>
);
