'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { Input } from '@cargo-ai/ui/primitives/input';
import { Label } from '@cargo-ai/ui/primitives/label';
import { Popover, PopoverContent, PopoverTrigger } from '@cargo-ai/ui/primitives/popover';
import { useId } from 'react';
import { sellsToLimit } from '@/lib/validators';

type SellsToChangeProps = {
  sellsTo: string;
  /** Where the form goes: it signs in if needed, then sorts the post again in the app. */
  action: string;
  label?: string;
  isButton?: boolean;
};

/**
 * Changing who the buyers are sorted for. Sorting again reads every person once more, so it
 * runs in the user's own workspace after sign-in, not on the free public read.
 */
export const SellsToChange = ({
  sellsTo,
  action,
  label = 'Change',
  isButton = false
}: SellsToChangeProps) => {
  const inputID = useId();
  return (
    <Popover>
      <PopoverTrigger asChild>
        {isButton === true ? (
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
            maxLength={sellsToLimit}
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
