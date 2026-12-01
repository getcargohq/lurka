'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { CheckIcon, CopyIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { normalizeError } from '@/lib/errors';
import { COPY_FEEDBACK_DURATION } from '@/lib/timing';

type CopyButtonProps = {
  text: string;
  /** The visible word, short. */
  label: string;
  /** What a screen reader hears: what is copied. */
  accessibleLabel: string;
};

/** A small quiet copy control with an icon, tucked into what it copies. */
export const CopyButton = ({ text, label, accessibleLabel }: CopyButtonProps) => {
  const [hasCopied, setHasCopied] = useState(false);

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setHasCopied(true);
      setTimeout(() => setHasCopied(false), COPY_FEEDBACK_DURATION);
    } catch (error) {
      toast.error(normalizeError(error));
    }
  };

  return (
    <Button
      size="xs"
      variant="ghost"
      onClick={copyText}
      aria-live="polite"
      aria-label={hasCopied === true ? undefined : accessibleLabel}
      className="text-muted-foreground hover:text-foreground"
    >
      {hasCopied === true ? (
        <CheckIcon className="animate-in fade-in" />
      ) : (
        <CopyIcon aria-hidden="true" />
      )}
      {hasCopied === true ? 'Copied' : label}
    </Button>
  );
};
