import { countLabel, describeQuietOrganizations } from '@/lib/format';
import type { TodayList } from '@/types';
import { TodayRow } from './TodayRow';

type TodayListCardProps = {
  todayRequest: Promise<TodayList>;
};

/** Today's companies, one card each, then how many others were quiet. */
export const TodayListCard = async ({ todayRequest }: TodayListCardProps) => {
  const today = await todayRequest;

  if (today.items.length === 0) {
    const { title, description } = describeEmptyToday(today);
    return (
      <section className="rounded-2xl border bg-card p-5">
        <h2 className="font-medium">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {today.items.map((item) => (
        <TodayRow key={item.organization.organizationID} item={item} />
      ))}
      <p className="pt-1 text-center text-sm text-muted-foreground">
        That is everything for today.{' '}
        {describeQuietOrganizations(today.items.length, today.quietOrganizationCount)}.
      </p>
    </div>
  );
};

/** What Today says with nothing to show: quiet companies, companies still being matched, or none yet. */
function describeEmptyToday(today: TodayList): { title: string; description: string } {
  if (today.quietOrganizationCount > 0) {
    return {
      title: 'Your companies were quiet',
      description: `${describeQuietOrganizations(0, today.quietOrganizationCount)}. New moments show up here each morning.`
    };
  }
  if (today.foundCompanyCount > 0) {
    return {
      title: 'Your first companies are on their way',
      description: `Your signals found ${countLabel(today.foundCompanyCount, 'company', 'companies')}. They show up here within about two hours, once Cargo has matched them.`
    };
  }
  return {
    title: 'No companies yet',
    description: 'They show up here once a signal finds one, usually the next morning.'
  };
}
