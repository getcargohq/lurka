'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { Button } from '@cargo-ai/ui/primitives/button';
import { CheckIcon, LinkIcon } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { toast } from 'sonner';
import { countClick } from '@/lib/countClick';
import { normalizeError } from '@/lib/errors';
import { COPY_FEEDBACK_DURATION } from '@/lib/timing';
import { XLogo } from '@/product/Brand';

type ShareActionsProps = {
  shareURL: string;
  /** What the post on X says above the link. */
  shareText: string;
  className?: string;
};

/**
 * Share the number on X with the answer's link, or copy the link: two small muted text actions
 * under the page's main button, flush with the text around them.
 */
export const ShareActions = ({ shareURL, shareText, className }: ShareActionsProps) => {
  const [hasCopied, setHasCopied] = useState(false);
  const intent = `https://x.com/intent/post?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareURL)}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareURL);
      setHasCopied(true);
      window.setTimeout(() => setHasCopied(false), COPY_FEEDBACK_DURATION);
    } catch (error) {
      toast.error(normalizeError(error));
    }
  };

  return (
    <div className={cn('flex flex-wrap gap-6', className)}>
      <Button asChild size="sm" variant="link" className={QUIET}>
        <a
          href={intent}
          aria-label="Share the number"
          target="_blank"
          rel="noreferrer"
          onClick={() => countClick('shareClicked')}
        >
          <Icon>
            <XLogo />
          </Icon>
          Share
        </a>
      </Button>
      <Button variant="link" size="sm" className={QUIET} onClick={copyLink} aria-live="polite">
        <Icon>{hasCopied === true ? <CheckIcon /> : <LinkIcon />}</Icon>
        {hasCopied === true ? 'Copied' : 'Copy link'}
      </Button>
    </div>
  );
};

/** No padding, so the text lines up with the page's; the icon is wrapped for the same reason. */
const QUIET =
  'h-auto gap-1.5 px-0 font-medium text-muted-foreground no-underline hover:text-foreground hover:no-underline';

const Icon = ({ children }: { children: ReactNode }) => (
  <span className="flex" aria-hidden="true">
    {children}
  </span>
);
