import { countLabel, unknownValue } from '@/lib/format';
import { ScoreLabel } from '@/product/ScoreLabel';
import { SectionCard } from '@/product/SectionCard';
import type { Organization } from '@/types';

type KeyFieldsCardProps = {
  organization: Organization;
};

export const KeyFieldsCard = ({ organization }: KeyFieldsCardProps) => {
  const fields = [
    {
      label: 'Location',
      value: organization.location !== '' ? organization.location : unknownValue
    },
    {
      label: 'Size',
      value:
        organization.employeeCount !== 0
          ? countLabel(organization.employeeCount, 'employee', 'employees')
          : unknownValue
    },
    {
      label: 'Industry',
      value: organization.industry !== '' ? organization.industry : unknownValue
    },
    { label: 'Contacts', value: String(organization.contactCount) }
  ];

  return (
    <SectionCard title="Key fields">
      <dl className="grid grid-cols-2 gap-6 text-sm sm:grid-cols-3 xl:grid-cols-5">
        <div>
          <dt className="text-xs text-muted-foreground">Company score</dt>
          <dd className="mt-1">
            <ScoreLabel
              band={organization.scoreBand}
              keyFactors={organization.keyFactors}
              score={organization.organizationScore}
            />
          </dd>
        </div>
        {fields.map((field) => (
          <div key={field.label}>
            <dt className="text-xs text-muted-foreground">{field.label}</dt>
            <dd className="mt-1">{field.value}</dd>
          </div>
        ))}
      </dl>
    </SectionCard>
  );
};
