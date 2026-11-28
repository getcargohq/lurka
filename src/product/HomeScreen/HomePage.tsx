import { redirect } from 'next/navigation';
import { onboardingPath } from '@/lib/routes';
import { PageFrame } from '@/product/PageFrame';
import { readHome } from '@/server/reads';
import { TodayContent } from './TodayContent';

export const HomePage = async () => {
  const { settings, todayRequest } = await readHome();

  // Nothing to look out for yet: onboarding asks what to start with.
  if (settings.signals.length === 0) redirect(onboardingPath);

  return (
    <PageFrame section="Today">
      <TodayContent todayRequest={todayRequest} settings={settings} />
    </PageFrame>
  );
};
