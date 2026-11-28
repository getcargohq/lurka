'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { Button } from '@cargo-ai/ui/primitives/button';
import { Input } from '@cargo-ai/ui/primitives/input';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { ArrowUp } from 'lucide-react';
import { type FormEvent, type ReactNode, useState } from 'react';
import type { ServerActionResult } from '@/types';

type PostComposerProps = {
  /** Starts the read and answers the post id, or why not. */
  onSubmit: (postURL: string) => Promise<ServerActionResult<string>>;
  /** Where to go with the post id once the read started. */
  onStarted: (postID: string, postURL: string) => void;
  initialValue?: string;
  /** Under the input, left of the arrow: the "You sell to" chip on Home. */
  chip?: ReactNode;
  inputRef?: React.Ref<HTMLInputElement>;
  autoFocus?: boolean;
  className?: string;
};

/**
 * The one box everything starts from: paste a post, press the arrow. The same box on the
 * landing page and on Home, as Olna's composer is.
 */
export const PostComposer = ({
  onSubmit,
  onStarted,
  initialValue = '',
  chip,
  inputRef,
  autoFocus,
  className
}: PostComposerProps) => {
  const [postURL, setPostURL] = useState(initialValue);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const canSend = postURL.trim() !== '' && isBusy === false;

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (canSend === false) return;
    setIsBusy(true);
    setError(undefined);
    const result = await onSubmit(postURL.trim());
    if (result.isOk === true) {
      onStarted(result.data, postURL.trim());
      return;
    }
    setError(result.message);
    setIsBusy(false);
  };

  return (
    <div className={cn('flex w-full flex-col gap-2', className)}>
      <form
        className="flex w-full flex-col gap-2 rounded-2xl border bg-card p-2.5 pl-4 text-left shadow-sm transition-shadow focus-within:border-brand-border focus-within:ring-4 focus-within:ring-brand-subtle"
        onSubmit={(event) => void send(event)}
      >
        <Input
          ref={inputRef}
          autoFocus={autoFocus}
          aria-label="A link to a post on X"
          placeholder="Paste a link to a post on X..."
          className="h-10 border-0 bg-transparent px-0 text-base shadow-none focus-visible:ring-0"
          value={postURL}
          onChange={(event) => setPostURL(event.target.value)}
        />
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">{chip}</div>
          <Button
            type="submit"
            size="icon"
            variant="brand"
            className="size-10 shrink-0 rounded-xl disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
            disabled={canSend === false}
            aria-label="Find the buyers"
            title="Find the buyers"
          >
            {isBusy === true ? <Spinner /> : <ArrowUp />}
          </Button>
        </div>
      </form>
      {error !== undefined ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
};
