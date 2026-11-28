'use client';

import { Badge } from '@cargo-ai/ui/primitives/badge';
import { TableCell, TableRow } from '@cargo-ai/ui/primitives/table';
import { useAppStore } from '@/client/store';
import { formatRelativeDay } from '@/lib/format';
import { EntityAvatar } from '@/product/EntityAvatar';
import { ScoreLabel } from '@/product/ScoreLabel';
import type { Contact } from '@/types';

type ContactRowProps = {
  contact: Contact;
};

export const ContactRow = ({ contact }: ContactRowProps) => {
  const openContact = useAppStore((store) => store.openContact);

  return (
    <TableRow className="cursor-pointer" onClick={() => openContact(contact.contactID)}>
      <TableCell className="font-medium">
        <span className="flex items-center gap-2">
          <EntityAvatar name={contact.name} size="sm" />
          {contact.name}
        </span>
      </TableCell>
      <TableCell className="text-muted-foreground">{contact.title}</TableCell>
      <TableCell>{contact.organizationName}</TableCell>
      <TableCell>
        <ScoreLabel band={contact.scoreBand} keyFactors={contact.keyFactors} />
      </TableCell>
      <TableCell>
        <div className="flex gap-2">
          {contact.tags.map((tag) => (
            <Badge key={tag} variant="muted" className="w-28">
              {tag}
            </Badge>
          ))}
        </div>
      </TableCell>
      <TableCell className="text-muted-foreground">
        {formatRelativeDay(contact.lastActiveAt)}
      </TableCell>
      <TableCell className="text-muted-foreground tabular-nums">{contact.activityCount}</TableCell>
    </TableRow>
  );
};
