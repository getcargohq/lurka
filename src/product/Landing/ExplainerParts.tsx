import { cn } from '@cargo-ai/ui/lib/utils';
import { MessageCircleIcon, QuoteIcon, Repeat2Icon, ThumbsUpIcon } from 'lucide-react';
import type { Ref } from 'react';
import { formatEngagementVerb } from '@/lib/engagement';
import { formatCount } from '@/lib/format';
import { TypeSafeIcon } from '@/product/Brand';
import { PixelFace } from '@/product/PixelFace';
import { ProgressBar } from '@/product/ProgressBar';
import { Window } from '@/product/Window';
import type { ExplainerPerson, ExplainerReading } from '@/types';

const KIND_ICONS = {
  reply: MessageCircleIcon,
  comment: MessageCircleIcon,
  repost: Repeat2Icon,
  reaction: ThumbsUpIcon,
  quote: QuoteIcon
};
type ExplainerJevProps = {
  reading: ExplainerReading;
  couldBuy: number;
  engaged: number;
  /** What the post's network calls the engagement being read, as `getEngagementWords` says it. */
  engagementWords: string;
  people: number;
  /** Where a face docks to be read. */
  slotRef: Ref<HTMLSpanElement>;
  /** The "read / everyone" count the animation writes. */
  sortedCountRef: Ref<HTMLSpanElement>;
  progressRef: Ref<HTMLSpanElement>;
};

/** Jev in the explainer: the face being read, how it engaged, what it said, then the verdict. */
export const ExplainerJev = ({
  reading,
  couldBuy,
  engaged,
  engagementWords,
  people,
  slotRef,
  sortedCountRef,
  progressRef
}: ExplainerJevProps) => {
  const ReadingIcon = reading.person === null ? null : KIND_ICONS[reading.person.kind];
  return (
    <Window label="Jev 1.0" icon={<TypeSafeIcon className="h-2.75" />}>
      <div className="flex items-start gap-3">
        <span
          ref={slotRef}
          className="size-14 shrink-0 rounded-full border border-dashed border-foreground/40"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex min-h-5 items-center gap-1.5 font-medium">
            {ReadingIcon === null ? null : <ReadingIcon className="size-3.5" />}
            {reading.person === null ? null : formatEngagementVerb(reading.person.kind)}
          </span>
          <span className="line-clamp-3 min-h-13 text-xs text-secondary-foreground">
            {reading.isDone === true
              ? `Done. ${formatCount(couldBuy)} could buy.`
              : reading.person === null
                ? `Reading ${formatCount(engaged)} ${engagementWords}…`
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
              ? 'bg-buyer text-window-on-buyer'
              : 'bg-card text-muted-foreground'
          )}
        >
          {reading.person === null ? '' : reading.person.verdict}
        </span>
        <span ref={sortedCountRef} className="whitespace-nowrap text-muted-foreground">
          0 / {formatCount(people)}
        </span>
      </div>
      <span className="mt-2 block">
        <ProgressBar barRef={progressRef} />
      </span>
    </Window>
  );
};

/** One face on its way through the explainer, with how it engaged in its corner. */
export const ExplainerFace = ({
  person,
  setRef
}: {
  person: ExplainerPerson;
  setRef: (element: HTMLSpanElement | null) => void;
}) => {
  const Icon = KIND_ICONS[person.kind];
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
