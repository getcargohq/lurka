import { Button } from '@cargo-ai/ui/primitives/button';
import { PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { describeFilters, describeReach, estimateDailyCredits } from '@/lib/signals';
import { SectionCard } from '@/product/SectionCard';
import type { Settings, Signal, SignalDraft } from '@/types';
import { MomentIcon } from './MomentCard';
import { RemoveSignalButton } from './RemoveSignalButton';
import { SignalDialog } from './SignalDialog';

type SignalsCardProps = {
  settings: Settings;
  onSave: (draft: SignalDraft, signalID: string | null) => Promise<boolean>;
  onRemove: (signalID: string) => Promise<boolean>;
};

/** The signal being edited: a new one, an existing one, or none. */
type Editing = { signal: Signal | null } | null;

function describeSignal(signal: Signal): string {
  return [
    describeReach(signal.kind, signal.reach),
    describeFilters(signal),
    `up to ${signal.dailyLeadLimit} a day`
  ]
    .filter((part) => part !== '')
    .join(' · ');
}

export const SignalsCard = ({ settings, onSave, onRemove }: SignalsCardProps) => {
  const [editing, setEditing] = useState<Editing>(null);
  const { signals } = settings;
  const dailyCredits = signals.reduce((total, signal) => total + estimateDailyCredits(signal), 0);

  return (
    <SectionCard
      title="What we look out for"
      description={
        signals.length > 0
          ? `Each one is checked every day. Together up to ${dailyCredits} Cargo credits a day.`
          : 'The moments that make a company worth a hello. Each one is checked every day.'
      }
      action={
        <Button size="sm" onClick={() => setEditing({ signal: null })}>
          <PlusIcon />
          Add signal
        </Button>
      }
    >
      {signals.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nothing yet. Add a signal and Today starts filling up tomorrow morning.
        </p>
      ) : (
        <ul className="flex flex-col divide-y">
          {signals.map((signal) => (
            <li
              key={signal.id}
              className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <MomentIcon kind={signal.kind} />
                <div className="min-w-0">
                  <p className="text-sm font-medium">{signal.name}</p>
                  <p className="text-xs text-muted-foreground">{describeSignal(signal)}</p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button variant="outline" size="sm" onClick={() => setEditing({ signal })}>
                  Edit
                </Button>
                <RemoveSignalButton signal={signal} onRemove={() => void onRemove(signal.id)} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {editing !== null ? (
        <SignalDialog
          key={editing.signal !== null ? editing.signal.id : 'new'}
          initialDraft={editing.signal}
          isOpen={true}
          onOpenChange={(isOpen) => {
            if (isOpen === false) setEditing(null);
          }}
          onSave={(draft) => onSave(draft, editing.signal !== null ? editing.signal.id : null)}
        />
      ) : null}
    </SectionCard>
  );
};
