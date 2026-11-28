import { FieldGroup } from '@cargo-ai/ui/primitives/field';
import { SectionCard } from '@/product/SectionCard';
import type { ScoreRanges } from '@/types';
import { NumberField } from './NumberField';

type ScoreRangesCardProps = {
  idPrefix: string;
  ranges: ScoreRanges;
  onChange: (ranges: ScoreRanges) => void;
};

const rangeFields: Array<{ key: keyof ScoreRanges; label: string }> = [
  { key: 'excellent', label: 'Excellent from' },
  { key: 'good', label: 'Good from' },
  { key: 'fair', label: 'Fair from' }
];

export const ScoreRangesCard = ({ idPrefix, ranges, onChange }: ScoreRangesCardProps) => (
  <SectionCard
    title="Labels"
    description={`Scores run from 0 to 100. Anything under ${Number.isNaN(ranges.fair) === true ? 'Fair' : ranges.fair} is Not a fit.`}
  >
    <FieldGroup>
      {rangeFields.map((field) => (
        <NumberField
          key={field.key}
          id={`${idPrefix}-range-${field.key}`}
          label={field.label}
          value={ranges[field.key]}
          minimum={0}
          maximum={100}
          unit="of 100"
          onChange={(value) => onChange({ ...ranges, [field.key]: value })}
        />
      ))}
    </FieldGroup>
  </SectionCard>
);
