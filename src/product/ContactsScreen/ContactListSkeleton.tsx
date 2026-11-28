import { Skeleton } from '@cargo-ai/ui/primitives/skeleton';
import { contactCellWidths, contactColumns } from '@/lib/tables';
import { TableSkeleton } from '@/product/ListTable';

export const ContactListSkeleton = () => (
  <div>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
      <Skeleton className="h-9 w-96 max-w-full rounded-lg" />
      <Skeleton className="h-9 w-60 rounded-md max-sm:w-full" />
    </div>
    <TableSkeleton columns={contactColumns} cellWidths={contactCellWidths} />
  </div>
);
