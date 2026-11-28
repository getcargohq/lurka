import { Item, ItemActions, ItemContent, ItemGroup, ItemTitle } from '@cargo-ai/ui/primitives/item';
import { formatRelativeDay } from '@/lib/format';
import { SectionCard } from '@/product/SectionCard';
import type { OrganizationEvent } from '@/types';

type EventsCardProps = {
  organizationName: string;
  events: OrganizationEvent[];
};

export const EventsCard = ({ organizationName, events }: EventsCardProps) => (
  <SectionCard title={`Also noticed at ${organizationName}`}>
    {events.length === 0 ? (
      <p className="text-sm text-muted-foreground">Nothing else lately.</p>
    ) : (
      <ItemGroup className="-mx-4">
        {events.map((event) => (
          <Item key={event.eventID} size="sm">
            <ItemContent>
              <ItemTitle className="font-normal">{event.summary}</ItemTitle>
            </ItemContent>
            <ItemActions className="text-xs text-muted-foreground">
              {formatRelativeDay(event.occurredAt)}
            </ItemActions>
          </Item>
        ))}
      </ItemGroup>
    )}
  </SectionCard>
);
