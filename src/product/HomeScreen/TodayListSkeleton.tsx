import { Skeleton } from '@cargo-ai/ui/primitives/skeleton';

const cardIndexes = [0, 1, 2];

export const TodayListSkeleton = () => (
  <div className="flex flex-col gap-3">
    {cardIndexes.map((cardIndex) => (
      <div key={cardIndex} className="flex gap-4 rounded-2xl border bg-card p-5">
        <Skeleton className="size-8 shrink-0 rounded-md" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-3 w-48" />
        </div>
      </div>
    ))}
  </div>
);
