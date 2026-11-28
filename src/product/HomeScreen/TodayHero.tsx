import type { TodayList } from '@/types';
import { TodayGreeting } from './TodayGreeting';

type TodayHeroProps = {
  todayRequest: Promise<TodayList>;
};

export const TodayHero = async ({ todayRequest }: TodayHeroProps) => {
  const today = await todayRequest;
  const itemCount = today.items.length;

  return (
    <div className="animate-in fade-in">
      <p className="text-sm text-muted-foreground">
        <TodayGreeting />, {today.userFirstName}
      </p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">
        {itemCount === 0
          ? 'Nothing new today'
          : `${itemCount} ${itemCount === 1 ? 'company' : 'companies'} worth a hello today`}
      </h1>
    </div>
  );
};
