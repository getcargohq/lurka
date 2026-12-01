import { useEffect, useState } from 'react';
import { formatCount } from '@/lib/format';
import {
  FACE_SIZE,
  getFaceFrame,
  getGeometry,
  getLandedOpacity,
  getLanePaths,
  getTarget,
  TIMING
} from '@/product/Landing/explainerGeometry';
import type { ExplainerPerson, ExplainerReading, ExplainerRefs, ExplainerRun } from '@/types';

/** Classes a face takes when it lands: a pink ring with the buyers, grey with everyone else. */
const BUYER_LOOK = ['rounded-full', 'ring-2', 'ring-buyer'];
const OTHER_LOOK = ['grayscale'];

/**
 * Plays the explainer's round on the elements the component renders: moves each face, writes
 * the counters and the bar, and tells Jev who it is reading. It runs only while the stage is on
 * screen and the tab is visible; less motion shows the finished state at once.
 */
export function useExplainerLoop({
  people,
  couldBuy,
  otherTotal,
  peopleCount,
  refs
}: {
  people: ExplainerPerson[];
  couldBuy: number;
  otherTotal: number;
  peopleCount: number;
  refs: ExplainerRefs;
}): ExplainerReading {
  const [reading, setReading] = useState<ExplainerReading>({
    person: null,
    isJudged: false,
    isDone: false
  });

  useEffect(() => {
    const stage = refs.stage.current;
    const elements = [
      refs.post.current,
      refs.jev.current,
      refs.slot.current,
      refs.buyers.current,
      refs.others.current
    ] as const;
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
    // A face's place in its row: how many earlier faces went the same way.
    const getOrder = (person: (typeof people)[number], index: number) =>
      people.slice(0, index).filter((earlier) => earlier.isBuyer === person.isBuyer).length;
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
      const svg = refs.svg.current;
      if (svg !== null)
        svg.setAttribute('viewBox', `0 0 ${stage.clientWidth} ${stage.clientHeight}`);
      getLanePaths(geometry).forEach((path, index) => {
        const line = refs.lines.current[index];
        if (line !== null && line !== undefined) line.setAttribute('d', path);
      });
    };

    const place = (index: number, x: number, y: number, size: number, opacity: number) => {
      const face = refs.faces.current[index];
      if (face === null || face === undefined) return;
      face.style.opacity = String(opacity);
      face.style.transform = `translate(${(x - FACE_SIZE / 2).toFixed(1)}px,${(y - FACE_SIZE / 2).toFixed(1)}px) scale(${(size / FACE_SIZE).toFixed(3)})`;
    };

    const setCounters = (buyers: number, others: number, read: number) => {
      if (refs.buyerCount.current !== null)
        refs.buyerCount.current.textContent = formatCount(buyers);
      if (refs.otherCount.current !== null)
        refs.otherCount.current.textContent = formatCount(others);
      if (refs.sortedCount.current !== null) {
        refs.sortedCount.current.textContent = `${formatCount(read)} / ${formatCount(peopleCount)}`;
      }
      if (refs.progress.current !== null) {
        refs.progress.current.style.transform = `scaleX(${peopleCount > 0 ? (read / peopleCount).toFixed(3) : 0})`;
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
        const face = refs.faces.current[index];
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
          getOrder(person, index),
          run.clock - run.roundStart - index * TIMING.gap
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
          const face = refs.faces.current[index];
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
          ? couldBuy
          : buyerCount > 0
            ? Math.round((couldBuy * landedBuyers) / buyerCount)
            : 0;
      const wantedOthers =
        isAllLanded === true
          ? otherTotal
          : otherCount > 0
            ? Math.round((otherTotal * landedOthers) / otherCount)
            : 0;
      const wantedRead =
        judgedCount === people.length
          ? peopleCount
          : Math.round((peopleCount * judgedCount) / people.length);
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
      if (run.endedAt > 0 && run.clock - run.endedAt > TIMING.hold) resetRound();
    };

    const settle = () => {
      measure();
      const geometry = run.geometry;
      if (geometry === null) return;
      people.forEach((person, index) => {
        const target = getTarget(geometry, person, getOrder(person, index));
        const face = refs.faces.current[index];
        if (face !== null && face !== undefined) {
          face.classList.add(...getLandingLook(person));
        }
        place(index, target.x, target.y, target.size, getLandedOpacity(person));
      });
      setCounters(couldBuy, otherTotal, peopleCount);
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
      run.clock = TIMING.gap * 0.7;
      run.frame = requestAnimationFrame(tick);
    }
    return () => {
      cancelAnimationFrame(run.frame);
      observer.disconnect();
      resizer.disconnect();
      document.removeEventListener('visibilitychange', resume);
    };
  }, [people, couldBuy, otherTotal, peopleCount, refs]);

  return reading;
}

function getLandingLook(person: ExplainerPerson): string[] {
  return person.isBuyer === true ? BUYER_LOOK : OTHER_LOOK;
}
