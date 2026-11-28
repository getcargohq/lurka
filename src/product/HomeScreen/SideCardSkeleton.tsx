import { Skeleton } from '@cargo-ai/ui/primitives/skeleton';
import { SectionCard } from '@/product/SectionCard';

type SideCardSkeletonProps = {
  title: string;
};

export const SideCardSkeleton = ({ title }: SideCardSkeletonProps) => (
  <SectionCard title={title}>
    <Skeleton className="h-4 w-3/4" />
  </SectionCard>
);
