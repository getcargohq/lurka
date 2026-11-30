'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { ArrowRightIcon } from 'lucide-react';

type OptionButtonProps = {
  title: string;
  detail: string | undefined;
  isBusy: boolean;
  isDisabled: boolean;
  onClick: () => void;
};

/** One workspace to pick in onboarding, with a spinner while picking it is under way. */
export const OptionButton = ({ title, detail, isBusy, isDisabled, onClick }: OptionButtonProps) => (
  <Button
    variant="outline"
    className="h-auto w-full justify-between gap-3 rounded-none border-window-edge bg-window-surface px-4 py-3 text-left shadow-window focus-visible:shadow-window-focus"
    disabled={isDisabled}
    onClick={onClick}
  >
    <span className="flex min-w-0 flex-col items-start">
      <span className="truncate text-sm font-medium">{title}</span>
      {detail !== undefined ? (
        <span className="text-xs font-normal text-muted-foreground">{detail}</span>
      ) : null}
    </span>
    {isBusy === true ? <Spinner /> : <ArrowRightIcon className="size-4 text-muted-foreground" />}
  </Button>
);
