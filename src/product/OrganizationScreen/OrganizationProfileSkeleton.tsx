import { Skeleton } from '@cargo-ai/ui/primitives/skeleton';
import { SectionCard } from '@/product/SectionCard';

const mainCardTitles = ['Why now', 'What you could say', 'Also noticed', 'Key fields'];
const sideCardTitles = ['Who to talk to', 'Owner', 'Was this useful?'];

export const OrganizationProfileSkeleton = () => (
  <div className="grid items-start gap-4 lg:grid-cols-3">
    <div className="space-y-4 lg:col-span-2">
      {mainCardTitles.map((title) => (
        <SectionCard key={title} title={title}>
          <div className="space-y-2">
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        </SectionCard>
      ))}
    </div>
    <div className="space-y-4">
      {sideCardTitles.map((title) => (
        <SectionCard key={title} title={title}>
          <div className="flex items-center gap-4">
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        </SectionCard>
      ))}
    </div>
  </div>
);
