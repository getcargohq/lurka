import { Field, FieldDescription, FieldLabel } from '@cargo-ai/ui/primitives/field';
import { ToggleGroup, ToggleGroupItem } from '@cargo-ai/ui/primitives/toggle-group';
import { companySizes, fundingStageLabels, fundingStages, signalKindInfo } from '@/lib/signals';
import type { CompanySize, FundingStage, SignalDraft, SignalFilters } from '@/types';
import { SignalQuestion } from './SignalQuestion';

type SignalFiltersFieldsProps = {
  draft: SignalDraft;
  /** The words the moment needs (roles, keywords, the tool), or the chips that narrow it. */
  part: 'question' | 'narrowing';
  onChange: (filters: Partial<SignalFilters>) => void;
};

/** The questions the signal's moment asks, and nothing else. */
export const SignalFiltersFields = ({ draft, part, onChange }: SignalFiltersFieldsProps) => {
  const { fields } = signalKindInfo[draft.kind];
  const { filters } = draft;
  // A signal on your own companies is narrowed by that list: no size or new titles to pick.
  const showsCompanySizes = fields.includes('companySizes') === true && draft.reach === 'market';
  const showsJobTitles =
    fields.includes('jobTitles') === true &&
    (draft.kind === 'jobOffers' || draft.reach === 'market');

  if (part === 'question') {
    return (
      <>
        {showsJobTitles === true ? (
          <SignalQuestion draft={draft} field="jobTitles" onChange={onChange} />
        ) : null}
        {fields.includes('keywords') === true ? (
          <SignalQuestion draft={draft} field="keywords" onChange={onChange} />
        ) : null}
        {fields.includes('tool') === true ? (
          <SignalQuestion draft={draft} field="tool" onChange={onChange} />
        ) : null}
      </>
    );
  }

  return (
    <>
      {fields.includes('fundingStages') === true ? (
        <Field>
          <FieldLabel>Which rounds?</FieldLabel>
          <ToggleGroup
            type="multiple"
            variant="outline"
            size="sm"
            spacing={2}
            className="flex-wrap"
            value={filters.fundingStages}
            onValueChange={(values) => onChange({ fundingStages: values as FundingStage[] })}
          >
            {fundingStages.map((stage) => (
              <ToggleGroupItem key={stage} value={stage} className="px-3">
                {fundingStageLabels[stage]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <FieldDescription>Leave them all off for any round.</FieldDescription>
        </Field>
      ) : null}
      {showsCompanySizes === true ? (
        <Field>
          <FieldLabel>How many people work there?</FieldLabel>
          <ToggleGroup
            type="multiple"
            variant="outline"
            size="sm"
            spacing={2}
            className="flex-wrap"
            value={filters.companySizes}
            onValueChange={(values) => onChange({ companySizes: values as CompanySize[] })}
          >
            {companySizes.map((size) => (
              <ToggleGroupItem key={size} value={size} className="px-3">
                {size}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <FieldDescription>Leave them all off for any size.</FieldDescription>
        </Field>
      ) : null}
    </>
  );
};
