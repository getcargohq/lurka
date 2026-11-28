'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { useState } from 'react';
import { useSettings } from '@/client/hooks';
import {
  buildDefaultSignalDraft,
  isSignalDraftReady,
  signalKindInfo,
  signalKindSlugs
} from '@/lib/signals';
import { SignalQuestion } from '@/product/SignalSettings';
import type { Settings, SignalDraft, SignalKind } from '@/types';
import { MomentChoice } from './MomentChoice';

type SignalsStepProps = {
  settings: Settings;
  onBack: () => void;
  onDone: () => void;
};

const buildStarterDrafts = (): Record<SignalKind, SignalDraft> => ({
  fundraising: buildDefaultSignalDraft('fundraising'),
  jobOffers: buildDefaultSignalDraft('jobOffers'),
  jobChanges: buildDefaultSignalDraft('jobChanges'),
  socialMentions: buildDefaultSignalDraft('socialMentions'),
  techAdoption: buildDefaultSignalDraft('techAdoption')
});

/** The moments to start with, each a daily check. The first list follows. */
export const SignalsStep = ({ settings, onBack, onDone }: SignalsStepProps) => {
  const editor = useSettings(settings);
  const [drafts, setDrafts] = useState(buildStarterDrafts);
  const [chosen, setChosen] = useState<SignalKind[]>(['fundraising']);
  const [isFinishing, setIsFinishing] = useState(false);
  const canFinish =
    chosen.length > 0 && chosen.every((kind) => isSignalDraftReady(drafts[kind]) === true);

  const toggle = (kind: SignalKind) => {
    setChosen(
      chosen.includes(kind) === true
        ? chosen.filter((candidate) => candidate !== kind)
        : [...chosen, kind]
    );
  };

  const finish = async () => {
    setIsFinishing(true);
    for (const kind of chosen) {
      if ((await editor.saveSignal(drafts[kind], null)) === false) {
        setIsFinishing(false);
        return;
      }
    }
    onDone();
  };

  return (
    <section className="flex flex-col gap-6">
      <div>
        <h2 className="text-base font-semibold">What should we look out for?</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick the moments that make a company worth a hello. You can change this any time.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        {signalKindSlugs.map((kind) => {
          const field = signalKindInfo[kind].requiredField;
          return (
            <MomentChoice
              key={kind}
              kind={kind}
              isChosen={chosen.includes(kind) === true}
              onToggle={() => toggle(kind)}
            >
              {field === 'jobTitles' || field === 'keywords' || field === 'tool' ? (
                <SignalQuestion
                  draft={drafts[kind]}
                  field={field}
                  onChange={(filters) =>
                    setDrafts({
                      ...drafts,
                      [kind]: { ...drafts[kind], filters: { ...drafts[kind].filters, ...filters } }
                    })
                  }
                />
              ) : undefined}
            </MomentChoice>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          onClick={() => void finish()}
          disabled={canFinish === false || isFinishing === true}
        >
          {isFinishing === true ? <Spinner /> : null}
          Show me my first list
        </Button>
        <Button variant="ghost" onClick={onBack}>
          Back
        </Button>
      </div>
    </section>
  );
};
