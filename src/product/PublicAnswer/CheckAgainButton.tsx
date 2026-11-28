'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { checkPost } from '@/server/actions/posts';

/** Reads the post again, from the same link. */
export const CheckAgainButton = ({ postID }: { postID: string }) => {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const tryAgain = () =>
    startTransition(async () => {
      const result = await checkPost(postID);
      if (result.isOk === false) {
        setError(result.message);
        return;
      }
      router.push(result.data);
      router.refresh();
    });
  return (
    <>
      <Button size="lg" onClick={tryAgain} disabled={isPending === true}>
        {isPending === true ? <Spinner /> : null}
        Try again
      </Button>
      {error !== null ? (
        <p role="alert" className="w-full text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </>
  );
};
