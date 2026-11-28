import { SideCardSkeleton } from './SideCardSkeleton';
import { TodayHeroSkeleton } from './TodayHeroSkeleton';
import { TodayListSkeleton } from './TodayListSkeleton';

const sideCardTitles = ['This week', 'You are looking out for', 'Every weekday'];

export const TodaySkeleton = () => (
  <div className="space-y-8">
    <TodayHeroSkeleton />
    <div className="grid items-start gap-4 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <TodayListSkeleton />
      </div>
      <div className="space-y-4">
        {sideCardTitles.map((title) => (
          <SideCardSkeleton key={title} title={title} />
        ))}
      </div>
    </div>
  </div>
);
