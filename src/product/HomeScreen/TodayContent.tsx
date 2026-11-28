import { Suspense } from 'react';
import type { Settings, TodayList } from '@/types';
import { DeliveryCard } from './DeliveryCard';
import { LookingOutCard } from './LookingOutCard';
import { SideCardSkeleton } from './SideCardSkeleton';
import { TodayErrorBoundary } from './TodayErrorBoundary';
import { TodayHero } from './TodayHero';
import { TodayHeroSkeleton } from './TodayHeroSkeleton';
import { TodayListCard } from './TodayListCard';
import { TodayListSkeleton } from './TodayListSkeleton';
import { WeekCard } from './WeekCard';

type TodayContentProps = {
  todayRequest: Promise<TodayList>;
  settings: Settings;
};

export const TodayContent = ({ todayRequest, settings }: TodayContentProps) => (
  <TodayErrorBoundary>
    <div className="flex flex-col gap-6">
      <Suspense fallback={<TodayHeroSkeleton />}>
        <TodayHero todayRequest={todayRequest} />
      </Suspense>
      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Suspense fallback={<TodayListSkeleton />}>
            <TodayListCard todayRequest={todayRequest} />
          </Suspense>
        </div>
        <div className="flex flex-col gap-4">
          <Suspense fallback={<SideCardSkeleton title="This week" />}>
            <WeekCard todayRequest={todayRequest} />
          </Suspense>
          <LookingOutCard settings={settings} />
          <DeliveryCard settings={settings} />
        </div>
      </div>
    </div>
  </TodayErrorBoundary>
);
