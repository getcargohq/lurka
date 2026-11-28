import { organizationCellWidths, organizationColumns } from '@/lib/tables';
import { TableSkeleton } from '@/product/ListTable';
import { PageFrame } from '@/product/PageFrame';

export const OrganizationsPageSkeleton = () => (
  <PageFrame section="Companies" heading="Companies">
    <TableSkeleton columns={organizationColumns} cellWidths={organizationCellWidths} />
  </PageFrame>
);
