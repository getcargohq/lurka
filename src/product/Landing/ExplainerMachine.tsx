'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { useEffect, useMemo, useRef, useState } from 'react';
import { buildExplainerRound } from '@/lib/explainer';
import { formatCount } from '@/lib/format';
import { getStringSeed } from '@/lib/pixelArt';
import { OutcomeWindow } from '@/product/OutcomeWindow';
import { PixelSky } from '@/product/PixelSky';
import { PostWindow } from '@/product/PostWindow';
import type { ExplainerPerson, ExplainerReading, ExplainerRun, PostSummary } from '@/types';
import { ExplainerFace, ExplainerJev } from './ExplainerParts';
import {
  faceSize,
  getFaceFrame,
  getGeometry,
  getLandedOpacity,
  getLanePaths,
  getTarget,
  timing
} from './explainerGeometry';

type ExplainerMachineProps = {
  /** A real public answer: its post, its numbers and its buyers' paraphrases drive the round. */
  summary: PostSummary;
};

/** Classes a face takes when it lands: a pink ring with the buyers, grey with everyone else. */
const buyerLook = ['rounded-full', 'ring-2', 'ring-buyer'];
const otherLook = ['grayscale'];

function getLandingLook(person: ExplainerPerson): string[] {
  return person.isBuyer === true ? buyerLook : otherLook;
}

/**
 * The home page's explainer, a real answer replayed: the post, the people who engaged flowing
 * into Jev one by one, each read and sorted, and the two counters climbing to the answer's real
 * numbers. Faces are made up; buyers carry the answer's real paraphrases. Anyone who asked for
 * less motion sees the finished state.
 */
export const ExplainerMachine = ({ summary }: ExplainerMachineProps) => {
  const people = useMemo(() => buildExplainerRound(summary), [summary]);
  const { post, breakdown, counts } = summary;
  const otherTotal = Math.max(0, counts.people - breakdown.couldBuy);
  const stageRef = useRef<HTMLDivElement>(null);
  const postRef = useRef<HTMLDivElement>(null);
  const jevRef = useRef<HTMLDivElement>(null);
  const slotRef = useRef<HTMLSpanElement>(null);
  const buyersRef = useRef<HTMLDivElement>(null);
  const othersRef = useRef<HTMLDivElement>(null);
  const faceRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const lineRefs = useRef<(SVGPathElement | null)[]>([]);
  const svgRef = useRef<SVGSVGElement>(null);
  const buyerCountRef = useRef<HTMLElement>(null);
  const otherCountRef = useRef<HTMLElement>(null);
  const sortedCountRef = useRef<HTMLSpanElement>(null);
  const progressRef = useRef<HTMLSpanElement>(null);
  const [reading, setReading] = useState<ExplainerReading>({
    person: null,
    isJudged: false,
    isDone: false
  });

  useEffect(() => {
    const stage = stageRef.current;
    const elements = [
      postRef.current,
      jevRef.current,
      slotRef.current,
      buyersRef.current,
      othersRef.current
    ];
    if (stage === null || elements.some((element) => element === null) === true) return;
    const isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches === true;
    const run: ExplainerRun = {
      clock: 0,
      last: 0,
      frame: 0,
      roundStart: 0,
      endedAt: 0,
      isOnScreen: true,
      shownBuyers: 0,
      shownOthers: 0,
      shownRead: 0,
      docked: people.map(() => false),
      judged: people.map(() => false),
      landed: people.map(() => false),
      geometry: null
    };
    const orders = people.map(
      (person, index) =>
        people.slice(0, index).filter((earlier) => earlier.isBuyer === person.isBuyer).length
    );
    const buyerCount = people.filter((person) => person.isBuyer === true).length;
    const otherCount = people.length - buyerCount;

    const measure = () => {
      const [postElement, jevElement, slotElement, buyersElement, othersElement] = elements;
      if (
        postElement === null ||
        jevElement === null ||
        slotElement === null ||
        buyersElement === null ||
        othersElement === null
      ) {
        return;
      }
      const geometry = getGeometry(stage, {
        post: postElement,
        jev: jevElement,
        slot: slotElement,
        buyers: buyersElement,
        others: othersElement
      });
      run.geometry = geometry;
      const svg = svgRef.current;
      if (svg !== null)
        svg.setAttribute('viewBox', `0 0 ${stage.clientWidth} ${stage.clientHeight}`);
      getLanePaths(geometry).forEach((path, index) => {
        const line = lineRefs.current[index];
        if (line !== null && line !== undefined) line.setAttribute('d', path);
      });
    };

    const place = (index: number, x: number, y: number, size: number, opacity: number) => {
      const face = faceRefs.current[index];
      if (face === null || face === undefined) return;
      face.style.opacity = String(opacity);
      face.style.transform = `translate(${(x - faceSize / 2).toFixed(1)}px,${(y - faceSize / 2).toFixed(1)}px) scale(${(size / faceSize).toFixed(3)})`;
    };

    const setCounters = (buyers: number, others: number, read: number) => {
      if (buyerCountRef.current !== null) buyerCountRef.current.textContent = formatCount(buyers);
      if (otherCountRef.current !== null) otherCountRef.current.textContent = formatCount(others);
      if (sortedCountRef.current !== null) {
        sortedCountRef.current.textContent = `${formatCount(read)} / ${formatCount(counts.people)}`;
      }
      if (progressRef.current !== null) {
        progressRef.current.style.transform = `scaleX(${counts.people > 0 ? (read / counts.people).toFixed(3) : 0})`;
      }
    };

    const resetRound = () => {
      run.roundStart = run.clock;
      run.endedAt = 0;
      run.shownBuyers = 0;
      run.shownOthers = 0;
      run.shownRead = 0;
      run.docked = people.map(() => false);
      run.judged = people.map(() => false);
      run.landed = people.map(() => false);
      people.forEach((_, index) => {
        const face = faceRefs.current[index];
        if (face === null || face === undefined) return;
        face.style.opacity = '0';
        face.classList.remove('grayscale', 'rounded-full', 'ring-2', 'ring-buyer');
      });
      setReading({ person: null, isJudged: false, isDone: false });
      setCounters(0, 0, 0);
    };

    const update = () => {
      const geometry = run.geometry;
      if (geometry === null) return;
      people.forEach((person, index) => {
        const frame = getFaceFrame(
          geometry,
          person,
          orders[index],
          run.clock - run.roundStart - index * timing.gap
        );
        if (
          frame.phase !== 'waiting' &&
          frame.phase !== 'travelling' &&
          run.docked[index] === false
        ) {
          run.docked[index] = true;
          setReading({ person, isJudged: false, isDone: false });
        }
        if (frame.isJudged === true && run.judged[index] === false) {
          run.judged[index] = true;
          setReading({ person, isJudged: true, isDone: false });
        }
        if (frame.phase === 'leaving' || frame.phase === 'landed') {
          const face = faceRefs.current[index];
          if (face !== null && face !== undefined) face.classList.add(...getLandingLook(person));
        }
        if (frame.phase === 'landed') run.landed[index] = true;
        place(index, frame.x, frame.y, frame.size, frame.opacity);
      });
      const landedBuyers = people.filter(
        (person, index) => person.isBuyer === true && run.landed[index] === true
      ).length;
      const landedOthers = people.filter(
        (person, index) => person.isBuyer === false && run.landed[index] === true
      ).length;
      const judgedCount = run.judged.filter((isJudged) => isJudged === true).length;
      const isAllLanded = landedBuyers + landedOthers === people.length;
      const wantedBuyers =
        isAllLanded === true
          ? breakdown.couldBuy
          : buyerCount > 0
            ? Math.round((breakdown.couldBuy * landedBuyers) / buyerCount)
            : 0;
      const wantedOthers =
        isAllLanded === true
          ? otherTotal
          : otherCount > 0
            ? Math.round((otherTotal * landedOthers) / otherCount)
            : 0;
      const wantedRead =
        judgedCount === people.length
          ? counts.people
          : Math.round((counts.people * judgedCount) / people.length);
      run.shownBuyers += (wantedBuyers - run.shownBuyers) * 0.12;
      run.shownOthers += (wantedOthers - run.shownOthers) * 0.12;
      run.shownRead += (wantedRead - run.shownRead) * 0.1;
      if (Math.abs(wantedBuyers - run.shownBuyers) < 0.5) run.shownBuyers = wantedBuyers;
      if (Math.abs(wantedOthers - run.shownOthers) < 0.5) run.shownOthers = wantedOthers;
      if (Math.abs(wantedRead - run.shownRead) < 0.5) run.shownRead = wantedRead;
      setCounters(
        Math.round(run.shownBuyers),
        Math.round(run.shownOthers),
        Math.round(run.shownRead)
      );
      if (isAllLanded === true && run.endedAt === 0) {
        run.endedAt = run.clock;
        setReading({ person: null, isJudged: false, isDone: true });
      }
      if (run.endedAt > 0 && run.clock - run.endedAt > timing.hold) resetRound();
    };

    const settle = () => {
      measure();
      const geometry = run.geometry;
      if (geometry === null) return;
      people.forEach((person, index) => {
        const target = getTarget(geometry, person, orders[index]);
        const face = faceRefs.current[index];
        if (face !== null && face !== undefined) {
          face.classList.add(...getLandingLook(person));
        }
        place(index, target.x, target.y, target.size, getLandedOpacity(person));
      });
      setCounters(breakdown.couldBuy, otherTotal, counts.people);
      setReading({ person: null, isJudged: false, isDone: true });
    };

    // The loop runs only while the stage is on screen and the tab is visible; off screen it stops
    // asking for frames altogether and picks up where it was when it comes back.
    const tick = (now: number) => {
      if (run.isOnScreen === false || document.hidden === true) {
        run.frame = 0;
        return;
      }
      const step = run.last === 0 ? 16 : Math.min(64, now - run.last);
      run.last = now;
      run.clock += step;
      update();
      run.frame = requestAnimationFrame(tick);
    };
    const resume = () => {
      if (isReduced === true || run.frame !== 0) return;
      if (run.isOnScreen === false || document.hidden === true) return;
      run.last = 0;
      run.frame = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        run.isOnScreen = entries.some((entry) => entry.isIntersecting === true);
        resume();
      },
      { threshold: 0.02 }
    );
    document.addEventListener('visibilitychange', resume);
    observer.observe(stage);
    const resizer = new ResizeObserver(() => {
      if (isReduced === true) {
        settle();
        return;
      }
      measure();
    });
    resizer.observe(stage);
    if (isReduced === true) {
      settle();
    } else {
      measure();
      resetRound();
      run.clock = timing.gap * 0.7;
      run.frame = requestAnimationFrame(tick);
    }
    return () => {
      cancelAnimationFrame(run.frame);
      observer.disconnect();
      resizer.disconnect();
      document.removeEventListener('visibilitychange', resume);
    };
  }, [people, breakdown.couldBuy, otherTotal, counts.people]);

  const seed = getStringSeed(post.postID);

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className="relative isolate flex flex-col items-center overflow-hidden border-2 border-window-edge bg-secondary px-4 pt-6 pb-7 shadow-window-lg lg:h-115 lg:flex-row lg:items-center lg:gap-0 lg:px-6 lg:py-0 xl:px-9"
    >
      <PixelSky seed={7 + (seed % 40)} className="-z-10" />
      <svg
        aria-hidden="true"
        ref={svgRef}
        className="pointer-events-none absolute inset-0 z-0 size-full overflow-visible"
      >
        {['stroke-background', 'stroke-buyer', 'stroke-background'].map((stroke, index) => (
          <path
            key={`${stroke}-${index === 1 ? 'buy' : index === 0 ? 'in' : 'no'}`}
            ref={(element) => {
              lineRefs.current[index] = element;
            }}
            className={cn('fill-none', stroke)}
            strokeWidth={index === 1 ? 3.5 : 2.5}
            strokeLinecap="round"
            strokeDasharray="0.1 8"
          />
        ))}
      </svg>
      <div ref={postRef} className="relative z-10 w-full max-w-md lg:w-56 lg:shrink-0 xl:w-60">
        <PostWindow post={post} isFocusable={false} />
      </div>
      <span className="h-36 lg:h-auto lg:min-w-12 lg:flex-1 xl:min-w-20" />
      <div ref={jevRef} className="relative z-10 w-full max-w-md lg:w-72 lg:shrink-0 xl:w-80">
        <ExplainerJev
          reading={reading}
          couldBuy={breakdown.couldBuy}
          engaged={counts.engaged}
          people={counts.people}
          slotRef={slotRef}
          sortedCountRef={sortedCountRef}
          progressRef={progressRef}
        />
      </div>
      <span className="h-28 lg:h-auto lg:min-w-12 lg:flex-1 xl:min-w-20" />
      <div className="relative z-10 grid w-full max-w-md grid-cols-2 gap-3.5 lg:flex lg:w-60 lg:shrink-0 xl:w-68 lg:flex-col lg:gap-6">
        <OutcomeWindow
          tone="buyer"
          count={0}
          countRef={buyerCountRef}
          aside={
            <span className="hidden text-muted-foreground lg:inline">
              of {formatCount(counts.engaged)} engaged
            </span>
          }
        >
          <div ref={buyersRef} className="mt-3 h-9" />
        </OutcomeWindow>
        <OutcomeWindow tone="muted" count={0} countRef={otherCountRef}>
          <div ref={othersRef} className="mt-3 h-9" />
        </OutcomeWindow>
      </div>
      <div className="pointer-events-none absolute inset-0 z-20">
        {people.map((person, index) => (
          <ExplainerFace
            key={person.seed}
            person={person}
            setRef={(element) => {
              faceRefs.current[index] = element;
            }}
          />
        ))}
      </div>
    </div>
  );
};
