import { cn } from '@cargo-ai/ui/lib/utils';
import { Skeleton } from '@cargo-ai/ui/primitives/skeleton';
import { CheckIcon } from 'lucide-react';
import { formatCount } from '@/lib/format';
import { feedLabels, getReadingSteps } from '@/lib/reading';
import { AnswerFrame, answerGrid, answerRight } from '@/product/AnswerFrame';
import { TypeSafeName, XLogo } from '@/product/Brand';
import { BuyersWall } from '@/product/BuyersWall';
import { JevWindow } from '@/product/JevWindow';
import { NotBuyersBreakdown } from '@/product/NotBuyersBreakdown';
import { pageColumn } from '@/product/PageColumn';
import { PostWindow } from '@/product/PostWindow';
import { SaidList, SaidPlaceholder, saidFooter } from '@/product/SaidList';
import { StickyColumn } from '@/product/StickyColumn';
import { Window } from '@/product/Window';
import type { PostCard, ReadingStep, ReadProgress } from '@/types';

type PublicReadingProps = {
  postID: string;
  post: PostCard | null;
  progress: ReadProgress | null;
};

/**
 * The public page while the post is read, in the answer's own layout so nothing moves when the
 * answer lands: the post, how many could buy so far and the four steps on the left; on the right
 * Jev's live progress, the buyers appearing as faces (the same faces the answer shows) and
 * everyone else counted. The page refreshes itself, so each visit is the latest progress.
 */
export const PublicReading = ({ postID, post, progress }: PublicReadingProps) => {
  const people = progress !== null ? progress.peopleCount : 0;
  const sorted = progress !== null ? progress.sortedCount : 0;
  const buyers = progress !== null ? progress.buyerCount : 0;
  const setAside = progress !== null ? progress.setAsideCount : 0;
  const others = Math.max(0, sorted - buyers - setAside);
  const feed = progress !== null ? progress.feed.slice(-3) : [];
  return (
    <section aria-live="polite" aria-busy="true" className={`${pageColumn} ${answerGrid}`}>
      <StickyColumn>
        <div className="flex min-w-0 flex-col gap-6 md:gap-7">
          {post !== null ? (
            <PostWindow post={post} hasViews className="w-full max-w-md" />
          ) : (
            <Window
              label="x.com/…"
              icon={<XLogo className="size-2.5" />}
              className="w-full max-w-md"
              bodyClassName="flex flex-col gap-2.5"
            >
              <Skeleton className="h-8 w-40 rounded-none" />
              <Skeleton className="h-4 w-full rounded-none" />
              <Skeleton className="h-4 w-3/4 rounded-none" />
            </Window>
          )}
          <div className="flex flex-col gap-2">
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {people > 0
                ? `Read ${formatCount(sorted)} of ${formatCount(people)} people`
                : 'Reading the post'}
            </span>
            <h1 className="flex flex-col">
              <span className="text-8xl leading-none font-semibold tracking-tighter text-buyer-text tabular-nums lg:text-9xl">
                {formatCount(buyers)}
              </span>{' '}
              <span className="mt-1 text-2xl leading-tight font-semibold tracking-tight lg:text-3xl">
                could buy <span className="text-muted-foreground">so far.</span>
              </span>
            </h1>
          </div>
          <Window label="steps" className="max-w-md" bodyClassName="p-0">
            <ol>
              {getReadingSteps(progress).map((step, index) => (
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
        </div>
      </StickyColumn>
      <div className={answerRight}>
        <AnswerFrame postID={postID}>
          <JevWindow
            line={getJevLine(progress)}
            share={getJevShare(progress)}
            rowsLabel="Latest people sorted"
            rows={feed.map((item, index) => ({
              key: `${sorted - feed.length + index}-${item.description}`,
              text: item.description,
              value: feedLabels[item.verdict],
              isBuyer: item.verdict === 'couldBuy'
            }))}
          />
          <div className="grid gap-4 sm:grid-cols-2 md:gap-5">
            <BuyersWall postID={postID} count={buyers} />
            <NotBuyersBreakdown
              total={others + setAside}
              groups={[
                { label: 'Creators', count: null },
                { label: 'Engineers', count: null },
                { label: 'Bots, promoters', count: setAside },
                { label: 'Others', count: others }
              ]}
            />
          </div>
          <SaidList
            footer={
              <p className={`${saidFooter} font-normal text-muted-foreground`}>
                What buyers said shows when the read is done
              </p>
            }
          >
            <SaidPlaceholder />
            <SaidPlaceholder />
            <SaidPlaceholder />
          </SaidList>
        </AnswerFrame>
      </div>
    </section>
  );
};

function getJevLine(progress: ReadProgress | null): string {
  if (progress === null || progress.stage === 'collecting') {
    const people = progress !== null ? progress.peopleCount : 0;
    return people > 0
      ? `Reading ${formatCount(people)} replies, reposts and quotes…`
      : 'Reading replies, reposts and quotes…';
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
