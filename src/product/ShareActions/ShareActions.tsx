'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { Button } from '@cargo-ai/ui/primitives/button';
import { CheckIcon, CopyIcon } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { countClick } from '@/lib/countClick';
import { normalizeError } from '@/lib/errors';
import { copyFeedbackDuration } from '@/lib/timing';
import { XLogo } from '@/product/Brand';

type ShareActionsProps = {
  shareURL: string;
  /** What the post on X says above the link. */
  shareText: string;
  hasCopy?: boolean;
  /** On a phone the share button spans the bar under the main one. */
  isFullWidth?: boolean;
  /** Under a full width main action, as a row of its own. */
  isOutlined?: boolean;
  className?: string;
};

/**
 * Share the number on X with the answer's link, or copy the link. Quiet buttons near the page's
 * main action, the same height as it.
 */
export const ShareActions = ({
  shareURL,
  shareText,
  hasCopy = true,
  isFullWidth = false,
  isOutlined = false,
  className
}: ShareActionsProps) => {
  const [hasCopied, setHasCopied] = useState(false);
  const intent = `https://x.com/intent/post?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareURL)}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareURL);
      setHasCopied(true);
      window.setTimeout(() => setHasCopied(false), copyFeedbackDuration);
    } catch (error) {
      toast.error(normalizeError(error));
    }
  };

  const variant = isOutlined === true ? 'outline' : 'ghost';

  return (
    <div className={cn('flex flex-wrap gap-1', className)}>
      <Button
        asChild
        size="lg"
        variant={variant}
        className={isFullWidth === true ? 'w-full' : undefined}
      >
        <a
          href={intent}
          target="_blank"
          rel="noreferrer"
          onClick={() => countClick('shareClicked')}
        >
          <XLogo />
          Share the number
        </a>
      </Button>
      {hasCopy === true ? (
        <Button variant={variant} size="lg" onClick={copyLink} aria-live="polite">
          {hasCopied === true ? <CheckIcon /> : <CopyIcon />}
          {hasCopied === true ? 'Copied' : 'Copy link'}
        </Button>
      ) : null}
    </div>
  );
};
