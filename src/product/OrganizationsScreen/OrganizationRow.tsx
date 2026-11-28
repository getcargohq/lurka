import { Badge } from '@cargo-ai/ui/primitives/badge';
import { TableCell, TableRow } from '@cargo-ai/ui/primitives/table';
import Link from 'next/link';
import { formatCompactNumber, unknownValue } from '@/lib/format';
import { buildOrganizationPath } from '@/lib/routes';
import { EntityAvatar } from '@/product/EntityAvatar';
import { ScoreLabel } from '@/product/ScoreLabel';
import type { Organization } from '@/types';
import { SaveButton } from './SaveButton';
import { Sparkline } from './Sparkline';

type OrganizationRowProps = {
  organization: Organization;
  onChange: (organization: Organization) => void;
};

export const OrganizationRow = ({ organization, onChange }: OrganizationRowProps) => (
  <TableRow>
    <TableCell>
      <Link
        href={buildOrganizationPath(organization.organizationID)}
        className="flex items-center gap-2 font-medium underline-offset-4 hover:underline"
      >
        <EntityAvatar name={organization.name} kind="organization" size="sm" />
        {organization.name}
      </Link>
    </TableCell>
    <TableCell>
      <div className="flex gap-2">
        {organization.tags.map((tag) => (
          <Badge key={tag} variant="muted" className="w-28">
            {tag}
          </Badge>
        ))}
      </div>
    </TableCell>
    <TableCell>
      <ScoreLabel band={organization.scoreBand} keyFactors={organization.keyFactors} />
    </TableCell>
    <TableCell className="tabular-nums">{organization.contactCount}</TableCell>
    <TableCell className="text-muted-foreground tabular-nums">
      {organization.contactGrowthPercent}%
    </TableCell>
    <TableCell className="text-muted-foreground tabular-nums">
      {organization.employeeCount !== 0
        ? formatCompactNumber(organization.employeeCount)
        : unknownValue}
    </TableCell>
    <TableCell>
      <Sparkline values={organization.weeklyActivityCounts} unitLabel="activities" />
    </TableCell>
    <TableCell className="text-right">
      <SaveButton organization={organization} onChange={onChange} />
    </TableCell>
  </TableRow>
);
