'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { Textarea } from '@cargo-ai/ui/primitives/textarea';
import { useRouter } from 'next/navigation';
import { useId, useState, useTransition } from 'react';
import { toast } from 'sonner';
import { SELLS_TO_CONFIG } from '@/lib/lurkaConfig';
import { Window } from '@/product/Window';
import { saveSellsTo } from '@/server/actions/settings';

/**
 * What the user sells, and to whom. Set, every post they check is sorted for it, a
 * competitor's included; empty, each read guesses from the post itself.
 */
export const SellsToCard = ({ sellsTo, isFixtures }: { sellsTo: string; isFixtures: boolean }) => {
  const router = useRouter();
  const inputID = useId();
  const [value, setValue] = useState(sellsTo);
  const [isPending, startTransition] = useTransition();
  const isChanged = value.trim() !== sellsTo;
  const save = () =>
    startTransition(async () => {
      const result = await saveSellsTo(value);
      if (result.isOk === false) {
        toast.error(result.message);
        return;
      }
      toast.success(result.data !== '' ? 'Saved. New reads sort for it.' : 'Cleared.');
      router.refresh();
    });
  return (
    <Window label="what you sell" bodyClassName="flex flex-col gap-4 p-5 font-sans text-base">
      <div className="flex flex-col gap-1">
        <h2 className="font-medium">What you sell, and to whom</h2>
        <p className="text-sm text-muted-foreground">
          Set it once and every post you check is sorted for it, a competitor&apos;s included.
          Empty, each read guesses from the post.
        </p>
      </div>
      <form
        className="flex flex-col gap-2.5"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <label htmlFor={inputID} className="sr-only">
          What you sell, and to whom
        </label>
        <Textarea
          id={inputID}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          maxLength={SELLS_TO_CONFIG.maxLength}
          rows={2}
          placeholder="A tool for B2B sales teams to find who to call this week"
          disabled={isFixtures === true}
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground tabular-nums">
            {value.length} / {SELLS_TO_CONFIG.maxLength}
          </span>
          <Button type="submit" size="sm" disabled={isChanged === false || isPending === true}>
            {isPending === true ? <Spinner /> : null}
            Save
          </Button>
        </div>
      </form>
    </Window>
  );
};
