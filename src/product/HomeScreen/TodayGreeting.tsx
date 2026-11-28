'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { useLocalHour } from '@/client/hooks';
import { greetByHour } from '@/lib/format';

export const TodayGreeting = () => {
  const { localHour } = useLocalHour();

  return (
    <span className={cn(localHour === null && 'invisible')}>
      {greetByHour(localHour !== null ? localHour : 0)}
    </span>
  );
};
