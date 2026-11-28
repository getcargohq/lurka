import { ExternalLinkIcon } from 'lucide-react';
import { formatRelativeDay } from '@/lib/format';
import { PriorityLabel } from '@/product/PriorityLabel';
import { SectionCard } from '@/product/SectionCard';
import type { OrganizationEvent, Priority } from '@/types';

type WhyNowCardProps = {
  reason: string;
  event: OrganizationEvent;
  priority: Priority | null;
};

export const WhyNowCard = ({ reason, event, priority }: WhyNowCardProps) => (
  <SectionCard
    title="Why now"
    description={formatRelativeDay(event.occurredAt)}
    action={priority !== null ? <PriorityLabel priority={priority} /> : null}
  >
    <p className="text-lg leading-relaxed text-foreground">{reason}</p>
    <a
      href={event.sourceURL}
      target="_blank"
      rel="noreferrer"
      className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
    >
      See the source
      <ExternalLinkIcon className="size-3.5" />
    </a>
  </SectionCard>
);
