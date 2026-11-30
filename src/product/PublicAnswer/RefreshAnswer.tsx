'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { checkIsRefreshable } from '@/lib/reading';
import { CheckedAge } from '@/product/CheckedAge';
import { refreshPublicPost } from '@/server/actions/posts';

/**
 * How old the answer is, and a way to read the post again once it is a day old. A refresh is a
 * new check of the visitor's day; a refusal (the daily cap) is said in place.
 */
export const RefreshAnswer = ({
  postID,
  judgedAt,
  now
}: {
  postID: string;
  judgedAt: string;
  now: number;
}) => {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  if (checkIsRefreshable(judgedAt, now) === false) return null;
  const refresh = () =>
    startTransition(async () => {
      const result = await refreshPublicPost(postID);
      if (result.isOk === false) {
        setError(result.message);
        return;
      }
      router.refresh();
    });
  return (
    <span className="flex flex-col gap-1 text-sm text-muted-foreground">
      <span className="flex flex-wrap items-center gap-1.5">
        <CheckedAge judgedAt={judgedAt} now={now} />
        <span aria-hidden="true">·</span>
        <Button
          variant="link"
          onClick={refresh}
          disabled={isPending === true}
          className="h-auto justify-start gap-1.5 px-0 font-normal text-muted-foreground hover:text-foreground"
        >
          {isPending === true ? (
            <span className="flex" aria-hidden="true">
              <Spinner />
            </span>
          ) : null}
          Refresh
        </Button>
      </span>
      {error !== null ? (
        <span role="alert" className="text-destructive">
          {error}
        </span>
      ) : null}
    </span>
  );
};
