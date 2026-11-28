import { Field, FieldLabel } from '@cargo-ai/ui/primitives/field';
import type { SignalDraft, SignalFilters } from '@/types';
import { TermsInput } from './TermsInput';
import { ToolPicker } from './ToolPicker';

type SignalQuestionProps = {
  draft: SignalDraft;
  field: 'jobTitles' | 'keywords' | 'tool';
  onChange: (filters: Partial<SignalFilters>) => void;
};

/** What a moment needs to know in plain words: the roles, the words or the tool. */
export const SignalQuestion = ({ draft, field, onChange }: SignalQuestionProps) => {
  const id = `signal-${draft.kind}-${field}`;
  if (field === 'tool') {
    return (
      <Field>
        <FieldLabel htmlFor={id}>Which tool?</FieldLabel>
        <ToolPicker
          id={id}
          value={draft.filters.tool}
          onChange={(tool) => onChange({ tool: tool.value })}
        />
      </Field>
    );
  }
  if (field === 'keywords') {
    return (
      <Field>
        <FieldLabel htmlFor={id}>Which words would their post use?</FieldLabel>
        <TermsInput
          id={id}
          terms={draft.filters.keywords}
          placeholder="pipeline visibility"
          onChange={(keywords) => onChange({ keywords })}
        />
      </Field>
    );
  }
  const isHiring = draft.kind === 'jobOffers';
  return (
    <Field>
      <FieldLabel htmlFor={id}>
        {isHiring === true ? 'Which roles are they hiring for?' : 'Which new titles count?'}
      </FieldLabel>
      <TermsInput
        id={id}
        terms={draft.filters.jobTitles}
        placeholder={isHiring === true ? 'Revenue operations' : 'Head of Sales'}
        onChange={(jobTitles) => onChange({ jobTitles })}
      />
    </Field>
  );
};
