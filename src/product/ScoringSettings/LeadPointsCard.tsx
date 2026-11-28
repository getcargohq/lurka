import { FieldGroup, FieldSeparator } from '@cargo-ai/ui/primitives/field';
import { SectionCard } from '@/product/SectionCard';
import type { LeadScoreSettings, MomentSlug } from '@/types';
import { MomentPointsFields } from './MomentPointsFields';
import { NumberField } from './NumberField';
import { WindowSelect } from './WindowSelect';

type LeadPointsCardProps = {
  draft: LeadScoreSettings;
  moments: Record<MomentSlug, boolean>;
  onChange: (changes: Partial<LeadScoreSettings>) => void;
};

export const LeadPointsCard = ({ draft, moments, onChange }: LeadPointsCardProps) => (
  <SectionCard title="Activity" description="Points for what a person does.">
    <FieldGroup>
      <WindowSelect
        id="lead-window"
        windowDays={draft.windowDays}
        onChange={(windowDays) => onChange({ windowDays })}
      />
      <FieldSeparator />
      <MomentPointsFields
        idPrefix="lead"
        momentPoints={draft.momentPoints}
        moments={moments}
        onChange={(momentPoints) => onChange({ momentPoints })}
      />
      <NumberField
        id="lead-new-to-company"
        label="New to the company"
        description="Joined their company in the period."
        value={draft.newToCompanyPoints}
        onChange={(newToCompanyPoints) => onChange({ newToCompanyPoints })}
      />
      <NumberField
        id="lead-organization-score"
        label="Company score"
        description="Full points when their company scores 100, none at 0."
        value={draft.organizationPoints}
        minimum={0}
        onChange={(organizationPoints) => onChange({ organizationPoints })}
      />
    </FieldGroup>
  </SectionCard>
);
