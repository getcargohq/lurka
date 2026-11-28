import { Skeleton } from '@cargo-ai/ui/primitives/skeleton';
import { SectionCard } from '@/product/SectionCard';

export const ContactProfileSkeleton = () => (
  <div className="space-y-4">
    <div className="flex items-center gap-4">
      <Skeleton className="size-10 shrink-0 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-56" />
      </div>
    </div>
    <Skeleton className="h-9 w-64 rounded-lg" />
    <SectionCard title="Lead score">
      <Skeleton className="h-8 w-12" />
      <div className="mt-4 space-y-2">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-3 w-48" />
        <Skeleton className="h-3 w-36" />
      </div>
    </SectionCard>
  </div>
);
