'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { Button } from '@cargo-ai/ui/primitives/button';
import { CheckIcon, CopyIcon, LinkIcon } from 'lucide-react';
import { type ReactNode, useState } from 'react';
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
  /** Small muted text actions under the main button: "Share" and "Copy link". */
  isQuiet?: boolean;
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
  isQuiet = false,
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

  const variant = isQuiet === true ? 'link' : isOutlined === true ? 'outline' : 'ghost';
  const size = isQuiet === true ? 'sm' : 'lg';
  // Flush with the text around it: no padding, and the icon wrapped so the kit's icon padding
  // does not apply.
  const quiet =
    isQuiet === true
      ? 'h-auto gap-1.5 px-0 font-medium text-muted-foreground no-underline hover:text-foreground hover:no-underline'
      : undefined;
  const wrapIcon = (icon: ReactNode) =>
    isQuiet === true ? (
      <span className="flex" aria-hidden="true">
        {icon}
      </span>
    ) : (
      icon
    );

  return (
    <div className={cn('flex flex-wrap', isQuiet === true ? 'gap-6' : 'gap-1', className)}>
      <Button
        asChild
        size={size}
        variant={variant}
        className={cn(isFullWidth === true ? 'w-full' : undefined, quiet)}
      >
        <a
          href={intent}
          aria-label={isQuiet === true ? 'Share the number' : undefined}
          target="_blank"
          rel="noreferrer"
          onClick={() => countClick('shareClicked')}
        >
          {wrapIcon(<XLogo />)}
          {isQuiet === true ? 'Share' : 'Share the number'}
        </a>
      </Button>
      {hasCopy === true ? (
        <Button
          variant={variant}
          size={size}
          className={quiet}
          onClick={copyLink}
          aria-live="polite"
        >
          {wrapIcon(
            hasCopied === true ? <CheckIcon /> : isQuiet === true ? <LinkIcon /> : <CopyIcon />
          )}
          {hasCopied === true ? 'Copied' : 'Copy link'}
        </Button>
      ) : null}
    </div>
  );
};
