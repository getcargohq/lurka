'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { Input } from '@cargo-ai/ui/primitives/input';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { Pencil } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { sellsToLimit } from '@/lib/validators';
import { unlockBuyers } from '@/server/actions/read';

type SellsToLineProps = {
  postID: string;
  sellsTo: string;
  /** Signed out, changing it goes through sign-in: a new line reads the post again. */
  signInHref: string | null;
};

/**
 * Who the buyers were judged for, worked out from the author's own profile, as one line
 * anyone can correct. A correction judges everyone again in the signed-in workspace.
 */
export const SellsToLine = ({ postID, sellsTo, signInHref }: SellsToLineProps) => {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [value, setValue] = useState(sellsTo);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const judgeAgain = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsBusy(true);
    setError(undefined);
    const result = await unlockBuyers(postID, value);
    setIsBusy(false);
    if (result.isOk === false) {
      setError(result.message);
      return;
    }
    setIsEditing(false);
    router.refresh();
  };

  if (isEditing === true) {
    return (
      <form className="flex flex-col gap-2" onSubmit={(event) => void judgeAgain(event)}>
        <label htmlFor="sells-to" className="text-xs text-muted-foreground">
          Could they buy…
        </label>
        <div className="flex gap-2">
          <Input
            id="sells-to"
            autoFocus
            maxLength={sellsToLimit}
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
          <Button type="submit" disabled={isBusy === true || value.trim() === ''}>
            {isBusy === true ? <Spinner /> : null}
            Judge again
          </Button>
          <Button type="button" variant="ghost" onClick={() => setIsEditing(false)}>
            Cancel
          </Button>
        </div>
        {error !== undefined ? <p className="text-sm text-destructive">{error}</p> : null}
      </form>
    );
  }

  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
      <span>
        Judged as buyers of <b className="font-medium text-foreground">{sellsTo}</b>
      </span>
      {signInHref !== null ? (
        <a
          href={signInHref}
          className="inline-flex items-center gap-1 underline-offset-4 hover:underline"
        >
          <Pencil className="size-3" aria-hidden="true" />
          Sign in to change it
        </a>
      ) : (
        <Button size="xs" variant="ghost" onClick={() => setIsEditing(true)}>
          <Pencil />
          Change
        </Button>
      )}
    </p>
  );
};
