'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { Input } from '@cargo-ai/ui/primitives/input';
import { Label } from '@cargo-ai/ui/primitives/label';
import { Popover, PopoverContent, PopoverTrigger } from '@cargo-ai/ui/primitives/popover';
import { PencilIcon } from 'lucide-react';
import { useId } from 'react';
import { SELLS_TO_CONFIG } from '@/lib/lurkaConfig';
import { describeSellsTo } from '@/lib/summary';

type SellsToChangeProps = {
  sellsTo: string;
  /** Where the form goes: it signs in if needed, then sorts the post again in the app. */
  action: string;
  label?: string;
  isButton?: boolean;
  /** The whole "Buyers for ..." line is the control, with a pencil, instead of a Change link. */
  isInline?: boolean;
};

/**
 * Changing who the buyers are sorted for. Sorting again reads every person once more, so it
 * runs in the user's own workspace after sign-in, not on the free public read.
 */
export const SellsToChange = ({
  sellsTo,
  action,
  label = 'Change',
  isButton = false,
  isInline = false
}: SellsToChangeProps) => {
  const inputID = useId();
  return (
    <Popover>
      <PopoverTrigger asChild>
        {isInline === true ? (
          <Button
            variant="link"
            className="h-auto max-w-full justify-start self-start gap-1.5 px-0 font-normal text-muted-foreground no-underline hover:text-foreground hover:no-underline"
          >
            <span className="min-w-0 truncate">
              Buyers for <b className="font-medium text-foreground">{describeSellsTo(sellsTo)}</b>
            </span>
            <span className="flex shrink-0" aria-hidden="true">
              <PencilIcon className="size-3.5" />
            </span>
            <span className="sr-only">{label}</span>
          </Button>
        ) : isButton === true ? (
          <Button variant="outline" size="lg">
            {label}
          </Button>
        ) : (
          <Button variant="link" className="h-auto px-0 font-medium text-foreground underline">
            {label}
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80">
        <form action={action} method="get" className="flex flex-col gap-3">
          <Label htmlFor={inputID}>Who do you sell to?</Label>
          <Input
            id={inputID}
            name="sellsTo"
            defaultValue={sellsTo}
            maxLength={SELLS_TO_CONFIG.maxLength}
            required
          />
          <p className="text-xs text-muted-foreground">
            Sorting again reads everyone once more, in your own Cargo workspace. About 2 credits.
          </p>
          <Button type="submit">Sort again</Button>
        </form>
      </PopoverContent>
    </Popover>
  );
};
