import type {
  FeedItem,
  JudgedPerson,
  PostSummary,
  PublicResult,
  ReadingStep,
  ReadProgress,
  RunningRead,
  StoredPublicRun,
  StoredRun
} from '../types';
import { publicConfig } from './lurkaConfig';
import { getPublicRole } from './paraphrase';
import { withEngagedCount } from './summary';

/** The feed keeps this many lines. */
export const feedLength = 4;

/** One line of the live feed: what Jev made of someone, in words that never identify them. */
export function describeFeedItem(person: JudgedPerson): FeedItem {
  if (person.promoter.isSetAside === true) {
    return { description: person.promoter.reason, verdict: 'setAside' };
  }
  if (person.judgement.role === 'bot') {
    return { description: 'Automated or engagement-farming account', verdict: 'setAside' };
  }
  if (person.judgement.role === 'company') {
    return { description: "A company's own account", verdict: 'other' };
  }
  const role = getPublicRole(person.title, person.judgement.role);
  if (person.isBuyer === true) {
    const company = person.company !== null ? 'bio names a company' : 'works at a matching company';
    return { description: `${role}, ${company}`, verdict: 'couldBuy' };
  }
  if (person.judgement.role === 'creator') {
    return { description: 'Posts for reach', verdict: 'creator' };
  }
  return { description: role, verdict: 'other' };
}

export function addFeedItem(feed: FeedItem[], item: FeedItem): FeedItem[] {
  return [...feed, item].slice(-feedLength);
}

export const feedLabels: Record<FeedItem['verdict'], string> = {
  couldBuy: 'Could buy',
  creator: 'Creator',
  setAside: 'Set aside',
  other: 'Not a fit'
};

/** The four steps on the reading screen, from where the read is. */
export function getReadingSteps(progress: ReadProgress | null): ReadingStep[] {
  const stage = progress !== null ? progress.stage : 'collecting';
  const order = ['collecting', 'sorting', 'checking', 'answer'];
  const at = order.indexOf(stage);
  const getStepState = (index: number): ReadingStep['state'] => {
    if (index < at) return 'done';
    return index === at ? 'now' : 'next';
  };
  const people = progress !== null ? progress.peopleCount : 0;
  return [
    {
      label:
        at > 0 ? 'Collected replies, reposts and quotes' : 'Collecting replies, reposts and quotes',
      state: getStepState(0),
      note: at > 0 ? `${people} people` : ''
    },
    {
      label: 'Sorting each person',
      state: getStepState(1),
      note: progress !== null && at >= 1 ? `${progress.sortedCount} / ${people}` : ''
    },
    {
      label: 'Checking possible buyers for paid promotion',
      state: getStepState(2),
      note:
        progress !== null && progress.candidateCount > 0
          ? `${progress.checkedCount} / ${progress.candidateCount}`
          : ''
    },
    { label: 'Your answer', state: getStepState(3), note: '' }
  ];
}

/** How much of the crowd is read, from 0 to 1. */
export function getReadShare(progress: ReadProgress | null): number {
  if (progress === null || progress.peopleCount === 0) return 0;
  return progress.sortedCount / progress.peopleCount;
}

/** What to do with a request to read a post, given what is stored for it. */
export function planRead(
  existing: StoredRun<unknown> | null,
  now: number
): 'answered' | 'running' | 'start' {
  if (existing === null) return 'start';
  if (existing.status === 'done') return 'answered';
  if (existing.status === 'failed') return 'start';
  return checkIsRunStale(existing, now) === true ? 'start' : 'running';
}

/** Whether a read said nothing for so long that it died with its instance. */
export function checkIsRunStale(run: RunningRead, now: number): boolean {
  return now - new Date(run.startedAt).getTime() > publicConfig.staleRunMilliseconds;
}

/** Whether a public answer is old enough to offer reading the post again. */
export function checkIsRefreshable(judgedAt: string, now: number): boolean {
  const judged = Date.parse(judgedAt);
  return (
    Number.isFinite(judged) === true &&
    now - judged > publicConfig.refreshAfterHours * 60 * 60 * 1000
  );
}

/** As `planRead`, for a public read, which may also be waiting in line. */
export function planPublicRead(
  existing: StoredPublicRun | null,
  now: number
): 'answered' | 'running' | 'queued' | 'start' {
  if (existing !== null && existing.status === 'queued') return 'queued';
  return planRead(existing, now);
}

/** The answer of a public read that is not waiting in line; the line is read from the queue. */
export function toPublicResult(run: StoredRun<PostSummary> | null): PublicResult {
  if (run === null) return { outcome: 'notRead' };
  if (run.status === 'running') {
    return { outcome: 'running', startedAt: run.startedAt, post: run.post, progress: run.progress };
  }
  if (run.status === 'failed') {
    return { outcome: 'failed', reason: run.reason, message: run.message };
  }
  return { outcome: 'done', summary: withEngagedCount(run.result) };
}
