import { cn } from '@cargo-ai/ui/lib/utils';
import { CheckIcon } from 'lucide-react';
import { formatCount } from '@/lib/format';
import { getPendingGroups } from '@/lib/notBuyers';
import { getEngagementWords } from '@/lib/platform';
import { FEED_LABELS, getReadingSteps } from '@/lib/reading';
import { AnswerColumns, AnswerWindows } from '@/product/AnswerFrame';
import { TypeSafeName } from '@/product/Brand';
import { PostStatement } from '@/product/PostStatement';
import { SAID_FOOTER, SaidPlaceholders } from '@/product/SaidList';
import { Window } from '@/product/Window';
import type { PostCard, ReadingStep, ReadProgress } from '@/types';

type ReadingViewProps = {
  postID: string;
  post: PostCard | null;
  progress: ReadProgress | null;
  /** In the app the page frame already sets the width and padding. */
  isInApp?: boolean;
};

/**
 * A post while it is read, public or in the app, in the answer's own layout so nothing moves when
 * the answer lands: the post, how many could buy so far and the four steps on the left; on the
 * right Jev's live progress, the buyers appearing as faces and everyone else counted. The page
 * refreshes itself, so each visit is the latest progress.
 */
export const ReadingView = ({ postID, post, progress, isInApp = false }: ReadingViewProps) => {
  const people = progress !== null ? progress.peopleCount : 0;
  const sorted = progress !== null ? progress.sortedCount : 0;
  const buyers = progress !== null ? progress.buyerCount : 0;
  const feed = progress !== null ? progress.feed : [];
  return (
    <AnswerColumns
      isInApp={isInApp}
      status={`${formatCount(buyers)} could buy so far. Read ${formatCount(sorted)} of ${formatCount(people)} people.`}
      left={
        <PostStatement
          postID={postID}
          post={post}
          eyebrow={
            people > 0
              ? `Read ${formatCount(sorted)} of ${formatCount(people)} people`
              : 'Reading the post'
          }
          number={formatCount(buyers)}
          layout={isInApp === true ? 'inline' : 'stacked'}
          sentence={
            <>
              could buy{isInApp === true ? <br /> : ' '}
              <span className="text-muted-foreground">so far.</span>
            </>
          }
        >
          <Window label="steps" className="max-w-md" bodyClassName="p-0">
            <ol>
              {getReadingSteps(progress, postID).map((step, index) => (
                <li
                  key={step.label}
                  className={cn(
                    'flex items-center gap-3 border-b border-foreground/15 px-3 py-2.5 last:border-b-0',
                    step.state === 'next' ? 'text-muted-foreground' : 'text-foreground'
                  )}
                  aria-current={step.state === 'now' ? 'step' : undefined}
                >
                  <StepMark state={step.state} />
                  <span className={cn('flex-1', step.state === 'now' ? 'font-semibold' : null)}>
                    {index === 1 ? (
                      <span className="inline-flex flex-wrap items-center gap-1.5">
                        Sorting each person with <TypeSafeName className="text-xs" />
                      </span>
                    ) : (
                      step.label
                    )}
                  </span>
                  <span className="text-muted-foreground tabular-nums">{step.note}</span>
                </li>
              ))}
            </ol>
          </Window>
          <p className="max-w-md font-mono text-xs leading-relaxed text-muted-foreground">
            Usually under a minute, a couple for big launches. You can close this tab: the link
            keeps the answer.
          </p>
        </PostStatement>
      }
      right={
        <AnswerWindows
          postID={postID}
          jevLine={getJevLine(progress, postID)}
          jevShare={getJevShare(progress)}
          jevRowsLabel="Latest people sorted"
          jevRows={feed.map((item, index) => ({
            key: `${sorted - feed.length + index}-${item.description}`,
            text: item.description,
            value: FEED_LABELS[item.verdict],
            isBuyer: item.verdict === 'couldBuy'
          }))}
          buyerCount={buyers}
          groups={getPendingGroups(Math.max(0, sorted - buyers))}
          said={isInApp === true ? undefined : <SaidPlaceholders />}
          saidFooter={
            <p className={cn(SAID_FOOTER, 'font-normal text-muted-foreground')}>
              What buyers said shows when the read is done
            </p>
          }
        />
      }
    />
  );
};

function getJevLine(progress: ReadProgress | null, postID: string): string {
  if (progress === null || progress.stage === 'collecting') {
    const people = progress !== null ? progress.peopleCount : 0;
    const words = getEngagementWords(postID);
    return people > 0 ? `Reading ${formatCount(people)} ${words}…` : `Reading ${words}…`;
  }
  if (progress.stage === 'sorting') {
    return `Sorting… ${formatCount(progress.sortedCount)} / ${formatCount(progress.peopleCount)}`;
  }
  if (progress.stage === 'checking') {
    return `Checking for paid promotion… ${formatCount(progress.checkedCount)} / ${formatCount(progress.candidateCount)}`;
  }
  return 'Writing your answer…';
}

function getJevShare(progress: ReadProgress | null): number {
  if (progress === null || progress.stage === 'collecting') return 0.04;
  if (progress.stage === 'sorting') {
    return progress.peopleCount > 0 ? Math.min(1, progress.sortedCount / progress.peopleCount) : 0;
  }
  if (progress.stage === 'checking') {
    return progress.candidateCount > 0
      ? Math.min(1, progress.checkedCount / progress.candidateCount)
      : 1;
  }
  return 1;
}

const StepMark = ({ state }: { state: ReadingStep['state'] }) => {
  if (state === 'done') {
    return (
      <span className="grid size-4 shrink-0 place-items-center bg-foreground" aria-hidden="true">
        <CheckIcon className="size-3 text-background" strokeWidth={3} />
      </span>
    );
  }
  if (state === 'now') {
    return (
      <span
        className="size-4 shrink-0 animate-pulse border border-window-edge bg-buyer motion-reduce:animate-none"
        aria-hidden="true"
      />
    );
  }
  return (
    <span
      className="size-4 shrink-0 border border-dashed border-foreground/40"
      aria-hidden="true"
    />
  );
};
