import { Button } from '@cargo-ai/ui/primitives/button';
import Link from 'next/link';
import { describePersonalDailyList } from '@/lib/personalDailyList';
import { SectionCard } from '@/product/SectionCard';
import type { Settings } from '@/types';

type DeliveryCardProps = {
  settings: Settings;
};

/** When and where this list arrives for the person, from their own daily list. */
export const DeliveryCard = ({ settings }: DeliveryCardProps) => (
  <SectionCard
    title="Your daily list"
    action={
      <Button asChild variant="link" size="xs">
        <Link href="/app/settings?tab=you">Change</Link>
      </Button>
    }
  >
    <p className="text-sm text-muted-foreground">
      {describePersonalDailyList(settings.personalDailyList)}
    </p>
  </SectionCard>
);
