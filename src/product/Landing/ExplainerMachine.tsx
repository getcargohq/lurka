'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { MessageCircleIcon, QuoteIcon, Repeat2Icon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { buildExplainerRound, explainerRoundSize } from '@/lib/explainer';
import { formatCount } from '@/lib/format';
import { getStringSeed } from '@/lib/pixelArt';
import { TypeSafeIcon } from '@/product/Brand';
import { OutcomeWindow } from '@/product/OutcomeWindow';
import { PixelFace } from '@/product/PixelFace';
import { PixelSky } from '@/product/PixelSky';
import { PostWindow } from '@/product/PostWindow';
import { ProgressBar } from '@/product/ProgressBar';
import { Window } from '@/product/Window';
import type {
  ExplainerBox,
  ExplainerGeometry,
  ExplainerPerson,
  ExplainerRun,
  PostSummary
} from '@/types';

type ExplainerMachineProps = {
  /** A real public answer: its post, its numbers and its buyers' paraphrases drive the round. */
  summary: PostSummary;
};

const kindIcons = { reply: MessageCircleIcon, repost: Repeat2Icon, quote: QuoteIcon };
const kindVerbs = { reply: 'replied', repost: 'reposted', quote: 'quoted' };

/** Milliseconds: between two faces, docking, reading, leaving, and the pause before a new round. */
const timing = { gap: 1150, dock: 380, read: 780, exit: 650, hold: 2900 };
const faceSize = 40;
const slotSize = 56;
const buyerCell = 36;
const otherCell = 28;
/** Classes a face takes when it lands: a pink ring with the buyers, grey with everyone else. */
const buyerLook = ['rounded-full', 'ring-2', 'ring-buyer'];
const otherLook = ['grayscale', 'opacity-60'];

function getLandingLook(person: ExplainerPerson): string[] {
  return person.isBuyer === true ? buyerLook : otherLook;
}

function getBox(stage: HTMLElement, element: HTMLElement): ExplainerBox {
  const outer = stage.getBoundingClientRect();
  const inner = element.getBoundingClientRect();
  return {
    x: inner.left - outer.left - stage.clientLeft,
    y: inner.top - outer.top - stage.clientTop,
    width: inner.width,
    height: inner.height
  };
}

function getEased(t: number): number {
  return 1 - (1 - t) ** 3;
}

function getEasedInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

function getTarget(geometry: ExplainerGeometry, person: ExplainerPerson, order: number) {
  if (person.isBuyer === true) {
    return {
      x: geometry.buyers.x + buyerCell / 2 + order * (buyerCell + 8),
      y: geometry.buyers.y + geometry.buyers.height / 2,
      size: buyerCell
    };
  }
  const perRow = Math.max(1, Math.floor(geometry.others.width / (otherCell * 0.84)));
  const row = Math.floor(order / perRow);
  const column = order % perRow;
  return {
    x: geometry.others.x + otherCell / 2 + column * otherCell * 0.84 + ((order * 37) % 5) - 2,
    y: geometry.others.y + geometry.others.height - otherCell / 2 - row * otherCell * 0.68,
    size: otherCell
  };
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
  const [reading, setReading] = useState<{
    person: ExplainerPerson | null;
    isJudged: boolean;
    isDone: boolean;
  }>({ person: null, isJudged: false, isDone: false });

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
      const postBox = getBox(stage, postElement);
      const jevBox = getBox(stage, jevElement);
      const isVertical = jevBox.y > postBox.y + postBox.height;
      const start =
        isVertical === true
          ? { x: postBox.x + postBox.width / 2, y: postBox.y + postBox.height + 8 }
          : { x: postBox.x + postBox.width + 8, y: postBox.y + postBox.height / 2 };
      const end =
        isVertical === true
          ? { x: jevBox.x + jevBox.width / 2, y: jevBox.y - 30 }
          : { x: jevBox.x - 30, y: jevBox.y + jevBox.height / 2 };
      const distance = Math.hypot(end.x - start.x, end.y - start.y);
      const geometry: ExplainerGeometry = {
        post: postBox,
        jev: jevBox,
        slot: getBox(stage, slotElement),
        buyers: getBox(stage, buyersElement),
        others: getBox(stage, othersElement),
        isVertical,
        travel: timing.gap * Math.max(1.4, Math.min(3, distance / 56))
      };
      run.geometry = geometry;
      const svg = svgRef.current;
      if (svg !== null)
        svg.setAttribute('viewBox', `0 0 ${stage.clientWidth} ${stage.clientHeight}`);
      const [inLine, buyLine, otherLine] = lineRefs.current;
      const buyBox = geometry.buyers;
      const otherBox = geometry.others;
      if (inLine === null || buyLine === null || otherLine === null) return;
      if (inLine === undefined || buyLine === undefined || otherLine === undefined) return;
      if (isVertical === false) {
        inLine.setAttribute('d', `M${start.x} ${start.y}H${jevBox.x}`);
        const fromX = jevBox.x + jevBox.width / 2 + 70;
        buyLine.setAttribute(
          'd',
          `M${fromX} ${jevBox.y}C${fromX} ${jevBox.y - 46} ${buyBox.x - 60} ${buyBox.y} ${buyBox.x - 12} ${buyBox.y}`
        );
        otherLine.setAttribute(
          'd',
          `M${fromX} ${jevBox.y + jevBox.height}C${fromX} ${jevBox.y + jevBox.height + 46} ${otherBox.x - 60} ${otherBox.y} ${otherBox.x - 12} ${otherBox.y}`
        );
        return;
      }
      inLine.setAttribute('d', `M${start.x} ${start.y}V${jevBox.y}`);
      const bottom = jevBox.y + jevBox.height;
      buyLine.setAttribute(
        'd',
        `M${jevBox.x + jevBox.width / 2 - 60} ${bottom}C${jevBox.x + jevBox.width / 2 - 60} ${bottom + 50} ${buyBox.x + buyBox.width / 2} ${buyBox.y - 80} ${buyBox.x + buyBox.width / 2} ${buyBox.y - 30}`
      );
      otherLine.setAttribute(
        'd',
        `M${jevBox.x + jevBox.width / 2 + 60} ${bottom}C${jevBox.x + jevBox.width / 2 + 60} ${bottom + 50} ${otherBox.x + otherBox.width / 2} ${otherBox.y - 80} ${otherBox.x + otherBox.width / 2} ${otherBox.y - 30}`
      );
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
        face.classList.remove('grayscale', 'opacity-60', 'rounded-full', 'ring-2', 'ring-buyer');
      });
      setReading({ person: null, isJudged: false, isDone: false });
      setCounters(0, 0, 0);
    };

    const update = () => {
      const geometry = run.geometry;
      if (geometry === null) return;
      const slot = { x: geometry.slot.x + slotSize / 2, y: geometry.slot.y + slotSize / 2 };
      const start =
        geometry.isVertical === true
          ? {
              x: geometry.post.x + geometry.post.width / 2,
              y: geometry.post.y + geometry.post.height + 8
            }
          : {
              x: geometry.post.x + geometry.post.width + 8,
              y: geometry.post.y + geometry.post.height / 2
            };
      const entry =
        geometry.isVertical === true
          ? { x: geometry.jev.x + geometry.jev.width / 2, y: geometry.jev.y - 30 }
          : { x: geometry.jev.x - 30, y: geometry.jev.y + geometry.jev.height / 2 };
      const docked = geometry.travel;
      const judgeFrom = docked + timing.dock;
      const leaveFrom = judgeFrom + timing.read;
      const landAt = leaveFrom + timing.exit;
      people.forEach((person, index) => {
        const t = run.clock - run.roundStart - index * timing.gap;
        if (t < 0) {
          place(index, start.x, start.y, faceSize, 0);
          return;
        }
        if (t < docked) {
          const u = t / docked;
          place(
            index,
            start.x + (entry.x - start.x) * u,
            start.y + (entry.y - start.y) * u,
            faceSize,
            Math.min(1, t / 300)
          );
          return;
        }
        if (run.docked[index] === false) {
          run.docked[index] = true;
          setReading({ person, isJudged: false, isDone: false });
        }
        if (t < judgeFrom) {
          const u = getEased((t - docked) / timing.dock);
          place(
            index,
            entry.x + (slot.x - entry.x) * u,
            entry.y + (slot.y - entry.y) * u,
            faceSize + (slotSize - faceSize) * u,
            1
          );
          return;
        }
        if (run.judged[index] === false && t - judgeFrom > timing.read * 0.42) {
          run.judged[index] = true;
          setReading({ person, isJudged: true, isDone: false });
        }
        if (t < leaveFrom) {
          place(index, slot.x, slot.y, slotSize, 1);
          return;
        }
        const target = getTarget(geometry, person, orders[index]);
        const face = faceRefs.current[index];
        if (face !== null && face !== undefined) {
          face.classList.add(...getLandingLook(person));
        }
        if (t < landAt) {
          const u = getEasedInOut((t - leaveFrom) / timing.exit);
          const bend =
            geometry.isVertical === true
              ? { x: (slot.x + target.x) / 2, y: geometry.jev.y + geometry.jev.height + 60 }
              : person.isBuyer === true
                ? { x: geometry.jev.x + geometry.jev.width / 2 + 40, y: geometry.jev.y - 70 }
                : { x: geometry.jev.x - 10, y: geometry.jev.y + geometry.jev.height + 70 };
          place(
            index,
            (1 - u) * (1 - u) * slot.x + 2 * (1 - u) * u * bend.x + u * u * target.x,
            (1 - u) * (1 - u) * slot.y + 2 * (1 - u) * u * bend.y + u * u * target.y,
            slotSize + (target.size - slotSize) * u,
            1
          );
          return;
        }
        run.landed[index] = true;
        place(index, target.x, target.y, target.size, 1);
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
        place(index, target.x, target.y, target.size, 1);
      });
      setCounters(breakdown.couldBuy, otherTotal, counts.people);
      setReading({ person: null, isJudged: false, isDone: true });
    };

    const tick = (now: number) => {
      const step = run.last === 0 ? 16 : Math.min(64, now - run.last);
      run.last = now;
      if (run.isOnScreen === true && document.hidden === false) {
        run.clock += step;
        update();
      }
      run.frame = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        run.isOnScreen = entries.some((entry) => entry.isIntersecting === true);
      },
      { threshold: 0.02 }
    );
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
    };
  }, [people, breakdown.couldBuy, otherTotal, counts.people]);

  const ReadingIcon = reading.person === null ? null : kindIcons[reading.person.kind];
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
        <PostWindow post={post} shadow="sm" isFocusable={false} />
      </div>
      <span className="h-36 lg:h-auto lg:min-w-12 lg:flex-1 xl:min-w-20" />
      <div ref={jevRef} className="relative z-10 w-full max-w-md lg:w-72 lg:shrink-0 xl:w-80">
        <Window label="Jev 1.0" icon={<TypeSafeIcon className="h-2.75" />}>
          <div className="flex items-start gap-3">
            <span
              ref={slotRef}
              className="size-14 shrink-0 rounded-full border border-dashed border-foreground/40"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="flex min-h-5 items-center gap-1.5 font-medium">
                {ReadingIcon === null ? null : <ReadingIcon className="size-3.5" />}
                {reading.person === null ? null : kindVerbs[reading.person.kind]}
              </span>
              <span className="line-clamp-3 min-h-13 text-xs text-secondary-foreground">
                {reading.isDone === true
                  ? `Done. ${formatCount(breakdown.couldBuy)} could buy.`
                  : reading.person === null
                    ? `Reading ${formatCount(counts.engaged)} replies, reposts and quotes…`
                    : reading.person.said}
              </span>
            </div>
          </div>
          <div className="mt-2 flex min-h-6.5 items-center justify-between gap-2.5">
            <span
              className={cn(
                'inline-flex h-6.5 items-center border border-window-edge px-2.5 font-medium transition-opacity',
                reading.isJudged === true && reading.person !== null ? 'opacity-100' : 'opacity-0',
                reading.person !== null && reading.person.isBuyer === true
                  ? 'bg-buyer'
                  : 'bg-card text-muted-foreground'
              )}
            >
              {reading.person === null ? '' : reading.person.verdict}
            </span>
            <span ref={sortedCountRef} className="whitespace-nowrap text-muted-foreground">
              0 / {formatCount(counts.people)}
            </span>
          </div>
          <span className="mt-2 block">
            <ProgressBar barRef={progressRef} />
          </span>
        </Window>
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
        {people.slice(0, explainerRoundSize).map((person, index) => (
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

const ExplainerFace = ({
  person,
  setRef
}: {
  person: ExplainerPerson;
  setRef: (element: HTMLSpanElement | null) => void;
}) => {
  const Icon = kindIcons[person.kind];
  return (
    <span
      ref={setRef}
      className="absolute top-0 left-0 size-10 opacity-0 transition-opacity will-change-transform"
    >
      <PixelFace seed={person.seed} className="size-10" />
      <span className="absolute -right-1.5 -bottom-1.5 grid size-5 place-items-center rounded-full border border-window-edge bg-card text-foreground">
        <Icon className="size-3" />
      </span>
    </span>
  );
};
