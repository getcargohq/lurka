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
    className="h-auto w-full justify-between gap-3 rounded-xl bg-card px-4 py-3 text-left font-normal shadow-none hover:border-foreground/30 hover:bg-card"
    disabled={isDisabled}
    onClick={onClick}
  >
    <span className="flex min-w-0 flex-col items-start">
      <span className="truncate text-sm font-medium">{title}</span>
      {detail !== undefined ? (
        <span className="text-xs text-muted-foreground">{detail}</span>
      ) : null}
    </span>
    <OptionState isBusy={isBusy} isDisabled={isDisabled} />
  </Button>
);

const OptionState = ({ isBusy, isDisabled }: { isBusy: boolean; isDisabled: boolean }) => {
  if (isBusy === true) return <Spinner />;
  if (isDisabled === true) return null;
  return <ArrowRightIcon className="size-4 text-muted-foreground" />;
};
