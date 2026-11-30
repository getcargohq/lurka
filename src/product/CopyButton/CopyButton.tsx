'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { CheckIcon, CopyIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { normalizeError } from '@/lib/errors';
import { copyFeedbackDuration } from '@/lib/timing';

type CopyButtonProps = {
  text: string;
  label: string;
  /** The main action of its card, drawn solid. */
  isPrimary?: boolean;
  /** A small quiet control with a copy icon, tucked into what it copies. */
  isCompact?: boolean;
  /** What a screen reader hears when the visible label is too short to say what is copied. */
  accessibleLabel?: string;
};

export const CopyButton = ({
  text,
  label,
  isPrimary,
  isCompact = false,
  accessibleLabel
}: CopyButtonProps) => {
  const [hasCopied, setHasCopied] = useState(false);

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setHasCopied(true);
      setTimeout(() => setHasCopied(false), copyFeedbackDuration);
    } catch (error) {
      toast.error(normalizeError(error));
    }
  };

  return (
    <Button
      size={isCompact === true ? 'xs' : 'sm'}
      variant={isPrimary === true ? 'default' : isCompact === true ? 'ghost' : 'outline'}
      onClick={copyText}
      aria-live="polite"
      aria-label={hasCopied === true || accessibleLabel === undefined ? undefined : accessibleLabel}
      className={isCompact === true ? 'text-muted-foreground hover:text-foreground' : undefined}
    >
      {hasCopied === true ? (
        <CheckIcon className="animate-in fade-in" />
      ) : isCompact === true ? (
        <CopyIcon aria-hidden="true" />
      ) : null}
      {hasCopied === true ? 'Copied' : label}
    </Button>
  );
};
