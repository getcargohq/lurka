'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { findBuyers } from '@/server/actions/read';

type ReadPromptProps = {
  postID: string;
  title: string;
  description: string;
  actionLabel: string;
};

/** A post with no result yet, or one whose read failed: the button starts it. */
export const ReadPrompt = ({ postID, title, description, actionLabel }: ReadPromptProps) => {
  const router = useRouter();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const read = async () => {
    setIsBusy(true);
    setError(undefined);
    const result = await findBuyers(postID);
    if (result.isOk === false) setError(result.message);
    setIsBusy(false);
    router.refresh();
  };

  return (
    <section className="flex flex-col items-start gap-3 rounded-2xl border bg-card p-5">
      <div>
        <h1 className="text-lg font-semibold">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <Button onClick={() => void read()} disabled={isBusy}>
        {isBusy === true ? <Spinner /> : null}
        {actionLabel}
      </Button>
      {error !== undefined ? <p className="text-sm text-destructive">{error}</p> : null}
    </section>
  );
};
