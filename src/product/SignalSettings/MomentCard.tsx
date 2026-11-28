'use client';

import { cn } from '@cargo-ai/ui/lib/utils';
import { Button } from '@cargo-ai/ui/primitives/button';
import {
  BanknoteIcon,
  BriefcaseIcon,
  CheckIcon,
  ChevronRightIcon,
  type LucideIcon,
  MessageCircleIcon,
  UserPlusIcon,
  WrenchIcon
} from 'lucide-react';
import { moments } from '@/lib/moments';
import { signalKindInfo } from '@/lib/signals';
import type { Moment, SignalKind } from '@/types';

export const signalIcons: Record<SignalKind, LucideIcon> = {
  fundraising: BanknoteIcon,
  jobOffers: BriefcaseIcon,
  jobChanges: UserPlusIcon,
  socialMentions: MessageCircleIcon,
  techAdoption: WrenchIcon
};

/** The moment a kind of signal finds, in the words a seller uses. */
export function findSignalMoment(kind: SignalKind): Moment {
  const moment = moments.find((candidate) => candidate.slug === signalKindInfo[kind].moment);
  if (moment === undefined) throw new Error(`No moment for the ${kind} signal.`);
  return moment;
}

type MomentIconProps = {
  kind: SignalKind;
};

export const MomentIcon = ({ kind }: MomentIconProps) => {
  const Icon = signalIcons[kind];
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">
      <Icon className="size-4" aria-hidden="true" />
    </span>
  );
};

type ChoiceMarkProps = {
  isChosen: boolean;
};

/** The tick a chosen moment shows. */
export const ChoiceMark = ({ isChosen }: ChoiceMarkProps) => (
  <span
    className={cn(
      'grid size-5 shrink-0 place-items-center rounded-md border',
      isChosen === true && 'border-foreground bg-foreground text-background'
    )}
  >
    {isChosen === true ? <CheckIcon className="size-3.5" aria-hidden="true" /> : null}
  </span>
);

type MomentCardProps = {
  kind: SignalKind;
  isChosen: boolean;
  /** Picked once, to go on, rather than ticked on and off. */
  isPicker?: boolean;
  onClick: () => void;
};

/** One moment worth a hello, picked by clicking it. */
export const MomentCard = ({ kind, isChosen, isPicker, onClick }: MomentCardProps) => {
  const moment = findSignalMoment(kind);
  return (
    <Button
      variant="outline"
      aria-pressed={isPicker === true ? undefined : isChosen}
      onClick={onClick}
      className={cn(
        'h-auto w-full items-center justify-start gap-3 rounded-xl px-4 py-3 text-left whitespace-normal',
        isChosen === true && 'border-foreground'
      )}
    >
      <MomentIcon kind={kind} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm font-medium">{moment.title}</span>
        <span className="text-xs font-normal text-muted-foreground">{moment.description}</span>
      </span>
      {isPicker === true ? (
        <ChevronRightIcon className="size-4 shrink-0 self-center text-muted-foreground" />
      ) : (
        <ChoiceMark isChosen={isChosen} />
      )}
    </Button>
  );
};
