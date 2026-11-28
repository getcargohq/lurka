'use client';

import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle
} from '@cargo-ai/ui/primitives/item';
import { useAppStore } from '@/client/store';
import { countLabel } from '@/lib/format';
import { EntityAvatar } from '@/product/EntityAvatar';
import { ScoreLabel } from '@/product/ScoreLabel';
import { SectionCard } from '@/product/SectionCard';
import type { Contact } from '@/types';

type ContactListCardProps = {
  contacts: Contact[];
};

export const ContactListCard = ({ contacts }: ContactListCardProps) => {
  const openContact = useAppStore((store) => store.openContact);

  return (
    <SectionCard
      title="Contact lists"
      description={countLabel(contacts.length, 'person', 'people')}
    >
      <ItemGroup className="-mx-4">
        {contacts.map((contact) => (
          <Item key={contact.contactID} asChild size="sm">
            <button
              type="button"
              className="text-left"
              onClick={() => openContact(contact.contactID)}
            >
              <ItemMedia>
                <EntityAvatar name={contact.name} size="sm" />
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{contact.name}</ItemTitle>
                <ItemDescription>{contact.title}</ItemDescription>
              </ItemContent>
              <ItemActions className="text-sm">
                <ScoreLabel band={contact.scoreBand} />
              </ItemActions>
            </button>
          </Item>
        ))}
      </ItemGroup>
    </SectionCard>
  );
};
