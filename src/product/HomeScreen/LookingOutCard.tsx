import { Badge } from '@cargo-ai/ui/primitives/badge';
import { Button } from '@cargo-ai/ui/primitives/button';
import Link from 'next/link';
import { moments } from '@/lib/moments';
import { SectionCard } from '@/product/SectionCard';
import type { Settings } from '@/types';

type LookingOutCardProps = {
  settings: Settings;
};

export const LookingOutCard = ({ settings }: LookingOutCardProps) => (
  <SectionCard
    title="You are looking out for"
    action={
      <Button asChild variant="link" size="xs">
        <Link href="/app/settings?tab=project">Change</Link>
      </Button>
    }
  >
    <div className="flex flex-wrap gap-2">
      {moments
        .filter((moment) => settings.moments[moment.slug])
        .map((moment) => (
          <Badge key={moment.slug} variant="muted">
            {moment.shortLabel}
          </Badge>
        ))}
    </div>
  </SectionCard>
);
