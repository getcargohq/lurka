'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { useMemo, useRef } from 'react';
import { useExplainerLoop } from '@/client/hooks/useExplainerLoop';
import { buildExplainerRound } from '@/lib/explainer';
import { formatCount } from '@/lib/format';
import { getStringSeed } from '@/lib/pixelArt';
import { getEngagementWords } from '@/lib/platform';
import { OutcomeWindow } from '@/product/OutcomeWindow';
import { PixelSky } from '@/product/PixelSky';
import { PostWindow } from '@/product/PostWindow';
import type { ExplainerRefs, PostSummary } from '@/types';
import { ExplainerFace, ExplainerJev } from './ExplainerParts';

type ExplainerMachineProps = {
  /** A real public answer: its post, its numbers and its buyers' paraphrases drive the round. */
  summary: PostSummary;
};

/**
 * The home page's explainer, a real answer replayed: the post, the people who engaged flowing
 * into Jev one by one, each read and sorted, and the two counters climbing to the answer's real
 * numbers. Faces are made up; buyers carry the answer's real paraphrases. Anyone who asked for
 * less motion sees the finished state.
 */
export const ExplainerMachine = ({ summary }: ExplainerMachineProps) => {
  const people = useMemo(() => buildExplainerRound(summary), [summary]);
  const { post, breakdown, counts } = summary;
  const stage = useRef<HTMLDivElement>(null);
  const postBox = useRef<HTMLDivElement>(null);
  const jev = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLSpanElement>(null);
  const buyers = useRef<HTMLDivElement>(null);
  const others = useRef<HTMLDivElement>(null);
  const faces = useRef<(HTMLSpanElement | null)[]>([]);
  const lines = useRef<(SVGPathElement | null)[]>([]);
  const svg = useRef<SVGSVGElement>(null);
  const buyerCount = useRef<HTMLElement>(null);
  const otherCount = useRef<HTMLElement>(null);
  const sortedCount = useRef<HTMLSpanElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  // One object for the whole life of the component, so the loop never restarts on a re-render.
  const refs = useMemo<ExplainerRefs>(
    () => ({
      stage,
      post: postBox,
      jev,
      slot,
      buyers,
      others,
      faces,
      lines,
      svg,
      buyerCount,
      otherCount,
      sortedCount,
      progress
    }),
    []
  );

  const reading = useExplainerLoop({
    people,
    couldBuy: breakdown.couldBuy,
    otherTotal: Math.max(0, counts.people - breakdown.couldBuy),
    peopleCount: counts.people,
    refs
  });

  const seed = getStringSeed(post.postID);

  return (
    <div
      ref={refs.stage}
      aria-hidden="true"
      className="relative isolate flex flex-col items-center overflow-hidden border-2 border-window-edge bg-secondary px-4 pt-6 pb-7 shadow-window-lg lg:h-115 lg:flex-row lg:items-center lg:gap-0 lg:px-6 lg:py-0 xl:px-9"
    >
      <PixelSky seed={7 + (seed % 40)} className="-z-10" />
      <svg
        aria-hidden="true"
        ref={refs.svg}
        className="pointer-events-none absolute inset-0 z-0 size-full overflow-visible"
      >
        {['stroke-background', 'stroke-buyer', 'stroke-background'].map((stroke, index) => (
          <path
            key={`${stroke}-${index === 1 ? 'buy' : index === 0 ? 'in' : 'no'}`}
            ref={(element) => {
              refs.lines.current[index] = element;
            }}
            className={cn('fill-none', stroke)}
            strokeWidth={index === 1 ? 3.5 : 2.5}
            strokeLinecap="round"
            strokeDasharray="0.1 8"
          />
        ))}
      </svg>
      <div ref={refs.post} className="relative z-10 w-full max-w-md lg:w-56 lg:shrink-0 xl:w-60">
        <PostWindow post={post} isFocusable={false} />
      </div>
      <span className="h-36 lg:h-auto lg:min-w-12 lg:flex-1 xl:min-w-20" />
      <div ref={refs.jev} className="relative z-10 w-full max-w-md lg:w-72 lg:shrink-0 xl:w-80">
        <ExplainerJev
          reading={reading}
          couldBuy={breakdown.couldBuy}
          engaged={counts.engaged}
          engagementWords={getEngagementWords(post.postID)}
          people={counts.people}
          slotRef={refs.slot}
          sortedCountRef={refs.sortedCount}
          progressRef={refs.progress}
        />
      </div>
      <span className="h-28 lg:h-auto lg:min-w-12 lg:flex-1 xl:min-w-20" />
      <div className="relative z-10 grid w-full max-w-md grid-cols-2 gap-3.5 lg:flex lg:w-60 lg:shrink-0 xl:w-68 lg:flex-col lg:gap-6">
        <OutcomeWindow
          tone="buyer"
          count={0}
          countRef={refs.buyerCount}
          aside={
            <span className="hidden text-muted-foreground lg:inline">
              of {formatCount(counts.engaged)} engaged
            </span>
          }
        >
          <div ref={refs.buyers} className="mt-3 h-9" />
        </OutcomeWindow>
        <OutcomeWindow tone="muted" count={0} countRef={refs.otherCount}>
          <div ref={refs.others} className="mt-3 h-9" />
        </OutcomeWindow>
      </div>
      <div className="pointer-events-none absolute inset-0 z-20">
        {people.map((person, index) => (
          <ExplainerFace
            key={person.seed}
            person={person}
            setRef={(element) => {
              refs.faces.current[index] = element;
            }}
          />
        ))}
      </div>
    </div>
  );
};
