import { cn } from '@cargo-ai/ui/lib/utils';
import { Button } from '@cargo-ai/ui/primitives/button';
import type { ReactNode } from 'react';
import { ChoiceMark, findSignalMoment, MomentIcon } from '@/product/SignalSettings';
import type { SignalKind } from '@/types';

type MomentChoiceProps = {
  kind: SignalKind;
  isChosen: boolean;
  onToggle: () => void;
  /** What the moment needs to know, opened under it once chosen. */
  children?: ReactNode;
};

/** A moment to start with, ticked on and off; its question stays with it. */
export const MomentChoice = ({ kind, isChosen, onToggle, children }: MomentChoiceProps) => {
  const moment = findSignalMoment(kind);
  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border bg-card transition-colors',
        isChosen === true && 'border-foreground'
      )}
    >
      <Button
        variant="ghost"
        aria-pressed={isChosen}
        onClick={onToggle}
        className="h-auto w-full justify-start gap-3 rounded-none px-4 py-3 text-left font-normal whitespace-normal active:scale-100"
      >
        <MomentIcon kind={kind} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-sm font-medium">{moment.title}</span>
          <span className="text-xs text-muted-foreground">{moment.description}</span>
        </span>
        <ChoiceMark isChosen={isChosen} />
      </Button>
      {isChosen === true && children !== undefined ? (
        <div className="border-t px-4 py-4">{children}</div>
      ) : null}
    </div>
  );
};
