import { Input } from '@cargo-ai/ui/primitives/input';
import type { FitRule } from '@/types';
import { CommaListInput } from './CommaListInput';

type FitRuleEditorProps = {
  rule: FitRule;
  onChange: (rule: FitRule) => void;
};

function readLimit(value: string): number | null {
  return value.trim() === '' ? null : Math.max(0, Math.round(Number(value)));
}

export const FitRuleEditor = ({ rule, onChange }: FitRuleEditorProps) => {
  if (rule.field === 'isInCRM') {
    return <span className="text-sm text-muted-foreground">Already in your CRM</span>;
  }
  if (rule.field === 'employeeCount') {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Input
          type="number"
          aria-label="Fewest people"
          placeholder="Any"
          min={0}
          value={rule.minimum !== null ? rule.minimum : ''}
          onChange={(event) => onChange({ ...rule, minimum: readLimit(event.target.value) })}
        />
        to
        <Input
          type="number"
          aria-label="Most people"
          placeholder="Any"
          min={0}
          value={rule.maximum !== null ? rule.maximum : ''}
          onChange={(event) => onChange({ ...rule, maximum: readLimit(event.target.value) })}
        />
        people
      </div>
    );
  }
  return (
    <CommaListInput
      label={rule.field === 'industry' ? 'Industries' : 'Locations'}
      placeholder={rule.field === 'industry' ? 'Software, Fintech' : 'France, United States'}
      values={rule.values}
      onChange={(values) => onChange({ ...rule, values })}
    />
  );
};
