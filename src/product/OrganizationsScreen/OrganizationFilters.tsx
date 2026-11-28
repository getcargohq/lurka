import { Button } from '@cargo-ai/ui/primitives/button';
import { Suspense, use } from 'react';
import { scoreBands } from '@/lib/scoreLabels';
import { organizationSortOptions } from '@/lib/tables';
import type {
  IndustryOption,
  OrganizationFilterValues,
  OrganizationSortKey,
  SortDirection
} from '@/types';
import { LabeledSelect } from './LabeledSelect';

type OrganizationFiltersProps = {
  values: OrganizationFilterValues;
  industryOptions?: Promise<IndustryOption[]>;
  onChange: (changes: Partial<OrganizationFilterValues>) => void;
};

const scoreOptions = [
  { value: 'any' as const, label: 'Any' },
  ...scoreBands.map((band) => ({ value: band, label: band }))
];

const anyIndustry: IndustryOption = { value: '', label: 'Any' };

type SortValue = `${OrganizationSortKey}:${SortDirection}`;

/** Each field once per direction, in words: names read A to Z, numbers highest first. */
const sortOptions = organizationSortOptions.flatMap((option) => {
  const isName = option.value === 'name';
  return [
    {
      value: `${option.value}:${isName === true ? 'ascending' : 'descending'}` as SortValue,
      label: `${option.label}, ${isName === true ? 'A to Z' : 'highest first'}`
    },
    {
      value: `${option.value}:${isName === true ? 'descending' : 'ascending'}` as SortValue,
      label: `${option.label}, ${isName === true ? 'Z to A' : 'lowest first'}`
    }
  ];
});

type IndustrySelectProps = {
  value: string;
  options: IndustryOption[];
  onChange: (industry: string) => void;
};

const IndustrySelect = ({ value, options, onChange }: IndustrySelectProps) => (
  <LabeledSelect
    label="Industry"
    isActive={value !== ''}
    value={value}
    options={[anyIndustry, ...options]}
    onChange={onChange}
  />
);

type LoadedIndustrySelectProps = Omit<IndustrySelectProps, 'options'> & {
  options: Promise<IndustryOption[]>;
};

const LoadedIndustrySelect = ({ options, ...props }: LoadedIndustrySelectProps) => (
  <IndustrySelect options={use(options)} {...props} />
);

export const OrganizationFilters = ({
  values,
  industryOptions,
  onChange
}: OrganizationFiltersProps) => {
  const hasFilters = values.scoreBand !== 'any' || values.industry !== '';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <LabeledSelect
        label="Score"
        isActive={values.scoreBand !== 'any'}
        value={values.scoreBand}
        options={scoreOptions}
        onChange={(scoreBand) => onChange({ scoreBand })}
      />
      {industryOptions !== undefined ? (
        <Suspense
          fallback={
            <IndustrySelect
              value={values.industry}
              options={[]}
              onChange={(industry) => onChange({ industry })}
            />
          }
        >
          <LoadedIndustrySelect
            value={values.industry}
            options={industryOptions}
            onChange={(industry) => onChange({ industry })}
          />
        </Suspense>
      ) : (
        <IndustrySelect
          value={values.industry}
          options={[]}
          onChange={(industry) => onChange({ industry })}
        />
      )}
      {hasFilters === true ? (
        <Button
          size="sm"
          variant="ghost"
          className="animate-in fade-in"
          onClick={() => onChange({ scoreBand: 'any', industry: '' })}
        >
          Clear filters
        </Button>
      ) : null}
      <div className="sm:ml-auto">
        <LabeledSelect
          label="Sort"
          value={`${values.sortBy}:${values.sortDirection}` as SortValue}
          options={sortOptions}
          onChange={(sort) => {
            const [sortBy, sortDirection] = sort.split(':') as [OrganizationSortKey, SortDirection];
            onChange({ sortBy, sortDirection });
          }}
        />
      </div>
    </div>
  );
};
