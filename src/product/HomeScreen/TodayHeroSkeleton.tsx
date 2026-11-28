import { Skeleton } from '@cargo-ai/ui/primitives/skeleton';

export const TodayHeroSkeleton = () => (
  <div className="space-y-2">
    <Skeleton className="h-4 w-40" />
    <Skeleton className="h-8 w-80" />
  </div>
);
