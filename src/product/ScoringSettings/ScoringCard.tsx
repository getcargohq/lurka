'use client';

import { Button } from '@cargo-ai/ui/primitives/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@cargo-ai/ui/primitives/dialog';
import { Spinner } from '@cargo-ai/ui/primitives/spinner';
import { Building2Icon, UsersIcon } from 'lucide-react';
import { useState } from 'react';
import { findScoreSettingsProblem, haveScoreSettingsChanged } from '@/lib/scoreSettingsDraft';
import { SectionCard } from '@/product/SectionCard';
import { SettingControlRow } from '@/product/SettingsScreen/SettingControlRow';
import type {
  LeadScoreSettings,
  MomentSlug,
  OrganizationScoreSettings,
  ScoreSettings
} from '@/types';
import { FitRulesCard } from './FitRulesCard';
import { LeadPointsCard } from './LeadPointsCard';
import { OrganizationActivityCard } from './OrganizationActivityCard';
import { ScoreHelpSheet } from './ScoreHelpSheet';
import { ScoreRangesCard } from './ScoreRangesCard';
import { TitleRulesCard } from './TitleRulesCard';

type ScoredKind = 'organizations' | 'leads';

type ScoringCardProps = {
  scores: ScoreSettings;
  moments: Record<MomentSlug, boolean>;
  onSave: (scores: ScoreSettings) => Promise<void>;
};

/** How companies and people are ranked: one row each, edited in a dialog. */
export const ScoringCard = ({ scores, moments, onSave }: ScoringCardProps) => {
  const [editing, setEditing] = useState<ScoredKind | null>(null);
  const { organization, lead } = scores;

  return (
    <SectionCard title="Scoring" description="How companies and people are ranked on your list.">
      <div className="flex flex-col divide-y">
        <SettingControlRow
          icon={<Building2Icon className="size-4" />}
          title="Companies"
          description={`Activity ${organization.behaviorWeightPercent}%, fit ${100 - organization.behaviorWeightPercent}%. Looks back ${organization.windowDays} days.`}
        >
          <Button variant="outline" size="sm" onClick={() => setEditing('organizations')}>
            Edit
          </Button>
        </SettingControlRow>
        <SettingControlRow
          icon={<UsersIcon className="size-4" />}
          title="People"
          description={`${describeTitleRules(lead.titleRules.length)} Looks back ${lead.windowDays} days.`}
        >
          <Button variant="outline" size="sm" onClick={() => setEditing('leads')}>
            Edit
          </Button>
        </SettingControlRow>
      </div>
      {editing !== null ? (
        <ScoreDialog
          kind={editing}
          scores={scores}
          moments={moments}
          onClose={() => setEditing(null)}
          onSave={onSave}
        />
      ) : null}
    </SectionCard>
  );
};

function describeTitleRules(count: number): string {
  if (count === 0) return 'No title rules.';
  return count === 1 ? '1 title rule.' : `${count} title rules.`;
}

type ScoreDialogProps = {
  kind: ScoredKind;
  scores: ScoreSettings;
  moments: Record<MomentSlug, boolean>;
  onClose: () => void;
  onSave: (scores: ScoreSettings) => Promise<void>;
};

/** One half of the scoring, edited apart from the page and saved at once. */
const ScoreDialog = ({ kind, scores, moments, onClose, onSave }: ScoreDialogProps) => {
  const [draft, setDraft] = useState(scores);
  const [isSaving, setIsSaving] = useState(false);
  const problem = findScoreSettingsProblem(draft);
  const hasChanges = haveScoreSettingsChanged(scores, draft);
  const isOrganizations = kind === 'organizations';
  const changeOrganization = (changes: Partial<OrganizationScoreSettings>) =>
    setDraft((current) => ({ ...current, organization: { ...current.organization, ...changes } }));
  const changeLead = (changes: Partial<LeadScoreSettings>) =>
    setDraft((current) => ({ ...current, lead: { ...current.lead, ...changes } }));

  const save = async () => {
    setIsSaving(true);
    try {
      await onSave(draft);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      open={true}
      onOpenChange={(isOpen) => {
        if (isOpen === false) onClose();
      }}
    >
      <DialogContent className="max-h-svh overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isOrganizations === true ? 'Company scores' : 'People scores'}</DialogTitle>
          <DialogDescription>
            Points add up, then each score is ranked against the rest.
          </DialogDescription>
        </DialogHeader>
        <div className="flex justify-end">
          <ScoreHelpSheet tab={kind} />
        </div>
        {isOrganizations === true ? (
          <div className="space-y-4">
            <OrganizationActivityCard
              draft={draft.organization}
              moments={moments}
              onChange={changeOrganization}
            />
            <FitRulesCard
              rules={draft.organization.fitRules}
              onChange={(fitRules) => changeOrganization({ fitRules })}
            />
            <ScoreRangesCard
              idPrefix="organization"
              ranges={draft.organization.ranges}
              onChange={(ranges) => changeOrganization({ ranges })}
            />
          </div>
        ) : (
          <div className="space-y-4">
            <LeadPointsCard draft={draft.lead} moments={moments} onChange={changeLead} />
            <TitleRulesCard
              rules={draft.lead.titleRules}
              onChange={(titleRules) => changeLead({ titleRules })}
            />
            <ScoreRangesCard
              idPrefix="lead"
              ranges={draft.lead.ranges}
              onChange={(ranges) => changeLead({ ranges })}
            />
          </div>
        )}
        {hasChanges === true && problem !== null ? (
          <p role="alert" className="text-sm text-destructive">
            {problem}
          </p>
        ) : null}
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={hasChanges === false || problem !== null || isSaving === true}
            aria-busy={isSaving}
            onClick={() => void save()}
          >
            {isSaving === true ? <Spinner /> : null}
            {isSaving === true ? 'Saving…' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
