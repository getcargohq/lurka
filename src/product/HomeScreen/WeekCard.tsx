import { SectionCard } from '@/product/SectionCard';
import type { TodayList } from '@/types';

type WeekCardProps = {
  todayRequest: Promise<TodayList>;
};

export const WeekCard = async ({ todayRequest }: WeekCardProps) => {
  const { week } = await todayRequest;
  const figures = [
    { value: week.worthHelloCount, label: 'Worth a hello' },
    { value: week.reachedCount, label: 'You reached' },
    { value: week.repliedCount, label: 'Replied' }
  ];

  return (
    <SectionCard title="This week">
      <dl className="grid grid-cols-3 gap-4">
        {figures.map((figure) => (
          <div key={figure.label} className="flex flex-col-reverse gap-1">
            <dt className="text-xs whitespace-nowrap text-muted-foreground">{figure.label}</dt>
            <dd className="text-2xl font-semibold tracking-tight tabular-nums">{figure.value}</dd>
          </div>
        ))}
      </dl>
    </SectionCard>
  );
};
