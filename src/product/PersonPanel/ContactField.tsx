'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { CheckIcon, CopyIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { buildEmailLookup } from '@/lib/email';
import { normalizeError } from '@/lib/errors';
import { buildProfileSearch } from '@/lib/phone';
import { copyFeedbackDuration } from '@/lib/timing';
import { findContact } from '@/server/actions/contacts';
import type { BoardPerson } from '@/types';

type ContactKind = 'email' | 'phone';

/** Credits a lookup costs, from Cargo's price for each tool (phone adds a LinkedIn search). */
const costLabels: Record<ContactKind, string> = {
  email: '1 to 4 credits',
  phone: '3 to 7 credits'
};

function getContact(person: BoardPerson, kind: ContactKind) {
  if (kind === 'email') {
    const domain = person.company !== null ? person.company.domain : '';
    return {
      value: person.email,
      isFound: person.emailStatus === 'found',
      isPending: person.emailStatus === 'pending',
      wasNotFound: person.emailStatus === 'notFound',
      missing:
        buildEmailLookup(person.name, person.website, domain) === null
          ? 'Needs a full name and a company website'
          : null
    };
  }
  return {
    value: person.phone,
    isFound: person.phoneStatus === 'found',
    isPending: false,
    wasNotFound: person.phoneStatus === 'notFound',
    missing:
      buildProfileSearch(person.name, person.company) === null
        ? 'Needs a full name and a company'
        : null
  };
}

/**
 * Someone's email or phone: the value with a copy button once found, else a button that looks
 * it up on the user's credits. Nothing is looked up until they ask, beyond buyers' emails.
 */
export const ContactField = ({ person, kind }: { person: BoardPerson; kind: ContactKind }) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const contact = getContact(person, kind);

  if (contact.isFound === true) return <FoundValue value={contact.value} kind={kind} />;
  if (contact.isPending === true || isPending === true) {
    return (
      <span className="inline-flex items-center gap-2 text-muted-foreground">
        <Spinner />
        Looking it up, about a minute
      </span>
    );
  }
  if (contact.missing !== null) {
    return <span className="text-muted-foreground">{contact.missing}</span>;
  }
  const lookUp = () =>
    startTransition(async () => {
      setMessage(null);
      const result = await findContact({ handle: person.handle, kind });
      if (result.isOk === false) setMessage(result.message);
      router.refresh();
    });
  const note = message !== null ? message : contact.wasNotFound === true ? 'Not found' : null;
  return (
    <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
      <Button variant="outline" size="sm" onClick={lookUp}>
        Find {kind}
      </Button>
      <span className="text-xs text-muted-foreground">
        {note !== null ? `${note} · ` : ''}
        {costLabels[kind]}
      </span>
    </span>
  );
};

const FoundValue = ({ value, kind }: { value: string; kind: ContactKind }) => {
  const [hasCopied, setHasCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setHasCopied(true);
      window.setTimeout(() => setHasCopied(false), copyFeedbackDuration);
    } catch (error) {
      toast.error(normalizeError(error));
    }
  };
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <span className="truncate font-medium">{value}</span>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={copy}
        aria-label={hasCopied === true ? 'Copied' : `Copy ${kind}`}
      >
        {hasCopied === true ? <CheckIcon /> : <CopyIcon />}
      </Button>
    </span>
  );
};
