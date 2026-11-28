'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle
} from '@cargo-ai/ui/primitives/item';
import { useAppStore } from '@/client/store';
import { formatDate } from '@/lib/format';
import { CopyButton } from '@/product/CopyButton';
import { EntityAvatar } from '@/product/EntityAvatar';
import { SectionCard } from '@/product/SectionCard';
import type { Contact } from '@/types';

type WhoToTalkToCardProps = {
  contact: Contact;
  organizationName: string;
};

export const WhoToTalkToCard = ({ contact, organizationName }: WhoToTalkToCardProps) => {
  const openContact = useAppStore((store) => store.openContact);

  return (
    <SectionCard title="Who to talk to">
      <Item asChild size="sm" className="-mx-4">
        <button type="button" className="text-left" onClick={() => openContact(contact.contactID)}>
          <ItemMedia>
            <EntityAvatar name={contact.name} size="lg" />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{contact.name}</ItemTitle>
            <ItemDescription>{contact.title}</ItemDescription>
          </ItemContent>
        </button>
      </Item>
      <ul className="space-y-1 text-sm text-muted-foreground">
        {contact.relationshipNote !== null ? <li>{contact.relationshipNote}</li> : null}
        {contact.joinedOrganizationAt !== null ? (
          <li>
            Joined {organizationName} on {formatDate(contact.joinedOrganizationAt)}
          </li>
        ) : null}
      </ul>
      <div className="flex gap-2">
        <Button asChild size="sm" variant="outline">
          <a href={contact.linkedinURL} target="_blank" rel="noreferrer">
            LinkedIn
          </a>
        </Button>
        <CopyButton text={contact.email} label="Copy email" />
      </div>
    </SectionCard>
  );
};
