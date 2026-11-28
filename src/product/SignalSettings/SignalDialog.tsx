import { Button } from '@cargo-ai/ui/primitives/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@cargo-ai/ui/primitives/dialog';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@cargo-ai/ui/primitives/field';
import { Input } from '@cargo-ai/ui/primitives/input';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { ToggleGroup, ToggleGroupItem } from '@cargo-ai/ui/primitives/toggle-group';
import { useState } from 'react';
import {
  buildDefaultSignalDraft,
  dailyLeadLimitMax,
  describeReach,
  estimateDailyCredits,
  isSignalDraftReady,
  signalKindInfo,
  signalKindSlugs
} from '@/lib/signals';
import type { SignalDraft, SignalKind, SignalReach } from '@/types';
import { findSignalMoment, MomentCard, MomentIcon } from './MomentCard';
import { SignalFiltersFields } from './SignalFiltersFields';

type SignalDialogProps = {
  /** The signal being edited, or null to add one. */
  initialDraft: SignalDraft | null;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  /** True once saved, which closes the dialog. */
  onSave: (draft: SignalDraft) => Promise<boolean>;
};

const reaches: SignalReach[] = ['market', 'watchlist'];

/**
 * Adding a signal is two steps: pick the moment, then answer the few
 * questions it asks. Editing opens on the questions.
 */
export const SignalDialog = ({ initialDraft, isOpen, onOpenChange, onSave }: SignalDialogProps) => {
  const isNew = initialDraft === null;
  const [draft, setDraft] = useState<SignalDraft | null>(initialDraft);
  const [isSaving, setIsSaving] = useState(false);

  const pick = (kind: SignalKind) => setDraft(buildDefaultSignalDraft(kind));

  const save = async (ready: SignalDraft) => {
    setIsSaving(true);
    const isSaved = await onSave(ready);
    setIsSaving(false);
    if (isSaved === true) onOpenChange(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-svh overflow-y-auto sm:max-w-xl">
        {draft === null ? (
          <>
            <DialogHeader>
              <DialogTitle>What should we look out for?</DialogTitle>
              <DialogDescription>
                Pick a moment that makes a company worth a hello. It is checked every day.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-2">
              {signalKindSlugs.map((kind) => (
                <MomentCard
                  key={kind}
                  kind={kind}
                  isChosen={false}
                  isPicker={true}
                  onClick={() => pick(kind)}
                />
              ))}
            </div>
          </>
        ) : (
          <SignalDetails
            draft={draft}
            isNew={isNew}
            isSaving={isSaving}
            onChange={setDraft}
            onBack={() => setDraft(null)}
            onCancel={() => onOpenChange(false)}
            onSave={save}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

type SignalDetailsProps = {
  draft: SignalDraft;
  isNew: boolean;
  isSaving: boolean;
  onChange: (draft: SignalDraft) => void;
  onBack: () => void;
  onCancel: () => void;
  onSave: (draft: SignalDraft) => Promise<void>;
};

const SignalDetails = ({
  draft,
  isNew,
  isSaving,
  onChange,
  onBack,
  onCancel,
  onSave
}: SignalDetailsProps) => {
  const info = signalKindInfo[draft.kind];
  const moment = findSignalMoment(draft.kind);

  return (
    <>
      <DialogHeader>
        <div className="flex items-center gap-3">
          <MomentIcon kind={draft.kind} />
          <div className="min-w-0 flex-1">
            <DialogTitle>{moment.title}</DialogTitle>
            <DialogDescription>{moment.description}</DialogDescription>
          </div>
        </div>
      </DialogHeader>
      <FieldGroup className="gap-6">
        <SignalFiltersFields
          draft={draft}
          part="question"
          onChange={(filters) => onChange({ ...draft, filters: { ...draft.filters, ...filters } })}
        />
        {info.canWatch === true ? (
          <Field>
            <FieldLabel>Which companies?</FieldLabel>
            <ToggleGroup
              type="single"
              variant="outline"
              className="w-full"
              value={draft.reach}
              onValueChange={(reach) => {
                if (reach !== '') onChange({ ...draft, reach: reach as SignalReach });
              }}
            >
              {reaches.map((reach) => (
                <ToggleGroupItem key={reach} value={reach} className="flex-1">
                  {describeReach(draft.kind, reach)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </Field>
        ) : null}
        <SignalFiltersFields
          draft={draft}
          part="narrowing"
          onChange={(filters) => onChange({ ...draft, filters: { ...draft.filters, ...filters } })}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field>
            <FieldLabel htmlFor="signal-daily-limit">A day, at most</FieldLabel>
            <Input
              id="signal-daily-limit"
              type="number"
              inputMode="numeric"
              min={1}
              max={dailyLeadLimitMax}
              value={draft.dailyLeadLimit}
              onChange={(event) =>
                onChange({ ...draft, dailyLeadLimit: Math.trunc(Number(event.target.value)) })
              }
            />
          </Field>
          <Field className="sm:col-span-2">
            <FieldLabel htmlFor="signal-name">Name</FieldLabel>
            <Input
              id="signal-name"
              value={draft.name}
              maxLength={60}
              onChange={(event) => onChange({ ...draft, name: event.target.value })}
            />
          </Field>
          <FieldDescription className="sm:col-span-3">
            Up to {draft.dailyLeadLimit} {draft.dailyLeadLimit === 1 ? 'company' : 'companies'} a
            day, at most {estimateDailyCredits(draft)} Cargo credits.
          </FieldDescription>
        </div>
      </FieldGroup>
      <DialogFooter className="sm:justify-between">
        {isNew === true ? (
          <Button variant="ghost" onClick={onBack}>
            Back
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            disabled={isSaving === true || isSignalDraftReady(draft) === false}
            onClick={() => void onSave(draft)}
          >
            {isSaving === true ? <Spinner /> : null}
            {isNew === true ? 'Add signal' : 'Save'}
          </Button>
        </div>
      </DialogFooter>
    </>
  );
};
