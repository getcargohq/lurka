'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { Button } from '@cargo-ai/ui/primitives/button';
import { Skeleton } from '@cargo-ai/ui/primitives/skeleton';
import { useEffect, useRef, useState } from 'react';
import { useRunAction } from '@/client/hooks';
import { requestFirstMessage, requestRewrittenMessage } from '@/client/requests';
import { CopyButton } from '@/product/CopyButton';
import { SectionCard } from '@/product/SectionCard';
import type { SuggestedMessage } from '@/types';

type MessageCardProps = {
  organizationID: string;
  initialMessage: SuggestedMessage | null;
};

const MessageSkeleton = () => (
  <div className="space-y-2" role="status" aria-label="Writing a message">
    <Skeleton className="h-4 w-full" />
    <Skeleton className="h-4 w-11/12" />
    <Skeleton className="h-4 w-2/3" />
  </div>
);

type MessageBodyProps = {
  message: SuggestedMessage | null;
  isWriting: boolean;
  hasFailed: boolean;
};

function chooseButtonLabel(message: SuggestedMessage | null, isWriting: boolean): string {
  if (isWriting === true) return 'Writing…';
  return message !== null ? 'Write it differently' : 'Try again';
}

const MessageBody = ({ message, isWriting, hasFailed }: MessageBodyProps) => {
  if (message !== null) {
    return (
      <p
        key={message.variantIndex}
        className={cn(
          'rounded-xl text-sm leading-relaxed bg-muted px-4 py-3 text-foreground animate-in fade-in transition-opacity',
          isWriting === true && 'opacity-40'
        )}
      >
        {message.text}
      </p>
    );
  }
  if (isWriting === true) return <MessageSkeleton />;
  return (
    <p className="text-sm text-muted-foreground">
      {hasFailed === true ? 'We could not write a message yet.' : 'No message yet.'}
    </p>
  );
};

export const MessageCard = ({ organizationID, initialMessage }: MessageCardProps) => {
  const [message, setMessage] = useState(initialMessage);
  const [isWriting, setIsWriting] = useState(initialMessage === null);
  const [hasFailed, setHasFailed] = useState(false);
  const hasStartedFirstWriteRef = useRef(false);
  const { runAction } = useRunAction();

  useEffect(() => {
    if (initialMessage !== null || hasStartedFirstWriteRef.current === true) return;
    hasStartedFirstWriteRef.current = true;
    requestFirstMessage(organizationID)
      .then(setMessage)
      .catch(() => setHasFailed(true))
      .finally(() => setIsWriting(false));
  }, [initialMessage, organizationID]);

  const writeDifferently = async () => {
    setIsWriting(true);
    setHasFailed(false);
    await runAction(async () => {
      setMessage(await requestRewrittenMessage(organizationID));
      return message !== null
        ? 'Here is another way to say it.'
        : 'Here is a message you could send.';
    });
    setIsWriting(false);
  };

  return (
    <SectionCard title="What you could say" description="A suggestion. Make it yours.">
      <MessageBody message={message} isWriting={isWriting} hasFailed={hasFailed} />
      <div className="flex flex-wrap gap-2">
        {message !== null ? (
          <CopyButton text={message.text} label="Copy message" isPrimary={true} />
        ) : null}
        <Button size="sm" variant="outline" onClick={writeDifferently} disabled={isWriting}>
          {chooseButtonLabel(message, isWriting)}
        </Button>
      </div>
    </SectionCard>
  );
};
