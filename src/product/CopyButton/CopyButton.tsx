'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { CheckIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { normalizeError } from '@/lib/errors';
import { copyFeedbackDuration } from '@/lib/timing';

type CopyButtonProps = {
  text: string;
  label: string;
  /** The main action of its card, drawn solid. */
  isPrimary?: boolean;
};

export const CopyButton = ({ text, label, isPrimary }: CopyButtonProps) => {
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
      size="sm"
      variant={isPrimary === true ? 'default' : 'outline'}
      onClick={copyText}
      aria-live="polite"
    >
      {hasCopied === true ? <CheckIcon className="animate-in fade-in" /> : null}
      {hasCopied === true ? 'Copied' : label}
    </Button>
  );
};
