import { publicConfig } from '@/lib/lurkaConfig';

/** Before anyone has checked a post here: an empty crowd, waiting for the first answer. */
export const FirstAnswerCard = () => (
  <div className="dark flex min-w-0 flex-col gap-5 rounded-3xl bg-background p-5 text-foreground shadow-lg ring-1 ring-edge md:p-7 dark:bg-card">
    <div className="flex items-end justify-between gap-4">
      <span className="flex flex-col">
        <span
          className="text-7xl leading-none font-semibold tracking-tighter text-muted-foreground md:text-8xl"
          aria-hidden="true"
        >
          ?
        </span>
        <span className="mt-2 text-base font-medium">could buy</span>
      </span>
      <span className="max-w-44 pb-1 text-right text-sm text-muted-foreground">
        Your number goes here.
      </span>
    </div>
    <div
      aria-hidden="true"
      className="grid gap-1"
      style={{ gridTemplateColumns: 'repeat(20, minmax(0, 1fr))' }}
    >
      {Array.from({ length: publicConfig.crowdSize }, (_, index) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: a dot has no identity beyond its place
          key={index}
          className="aspect-square rounded-full ring-1 ring-muted-foreground/40 ring-inset"
        />
      ))}
    </div>
    <p className="text-sm leading-relaxed text-muted-foreground">
      No post has been checked here yet. Paste yours: it becomes the first answer, and the top of
      this week’s leaderboard.
    </p>
  </div>
);
