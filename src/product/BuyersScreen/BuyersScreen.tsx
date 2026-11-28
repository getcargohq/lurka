'use client';

import { useEffect, useState } from 'react';
import { type BuyerScope, matchesSearch, pickScope } from '@/lib/buyerList';
import type { PostAnalysis } from '@/types';
import { BuyerDetail } from './BuyerDetail';
import { BuyerFooter } from './BuyerFooter';
import { BuyerList } from './BuyerList';

type BuyersScreenProps = {
  analysis: PostAnalysis;
};

function isTyping(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    (target instanceof HTMLElement && target.isContentEditable === true)
  );
}

/** A post's people, laid out as Olna's Review: the list, the person, what to do. J and K move. */
export const BuyersScreen = ({ analysis }: BuyersScreenProps) => {
  const [scope, setScope] = useState<BuyerScope>('buyers');
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const people = pickScope(analysis.people, scope).filter((person) =>
    matchesSearch(person, query)
  );
  const selected = people[Math.min(selectedIndex, Math.max(0, people.length - 1))];
  const scopeCounts: Record<BuyerScope, number> = {
    buyers: pickScope(analysis.people, 'buyers').length,
    all: analysis.people.length,
    setAside: pickScope(analysis.people, 'setAside').length
  };

  const move = (step: number) =>
    setSelectedIndex((current) => Math.min(Math.max(current + step, 0), people.length - 1));

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isTyping(event.target) === true || event.metaKey === true || event.ctrlKey === true) {
        return;
      }
      if (event.key === 'j' || event.key === 's') move(1);
      if (event.key === 'k') move(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="flex h-full min-h-0 flex-col md:flex-row">
      <BuyerList
        analysis={analysis}
        people={people}
        scope={scope}
        scopeCounts={scopeCounts}
        selectedIndex={selectedIndex}
        query={query}
        onScope={(next) => {
          setScope(next);
          setSelectedIndex(0);
        }}
        onQuery={(next) => {
          setQuery(next);
          setSelectedIndex(0);
        }}
        onPick={setSelectedIndex}
      />
      <section className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-auto px-6 py-8 md:px-10">
          {selected !== undefined ? (
            <BuyerDetail person={selected} authorHandle={analysis.post.authorHandle} />
          ) : (
            <p className="text-sm text-muted-foreground">Pick someone on the left.</p>
          )}
        </div>
        <footer className="border-t px-6 py-3 md:px-10">
          <BuyerFooter onSkip={() => move(1)} />
        </footer>
      </section>
    </div>
  );
};
