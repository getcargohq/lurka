import { Skeleton } from '@cargo-ai/ui/primitives/skeleton';
import { TableCell, TableRow } from '@cargo-ai/ui/primitives/table';
import { ListTable } from './ListTable';

type TableSkeletonProps = {
  columns: string[];
  cellWidths: string[];
};

const rowIndexes = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export const TableSkeleton = ({ columns, cellWidths }: TableSkeletonProps) => (
  <ListTable columns={columns}>
    {rowIndexes.map((rowIndex) => (
      <TableRow key={rowIndex}>
        {cellWidths.map((cellWidth, cellIndex) => (
          <TableCell key={columns[cellIndex]}>
            <span className="flex h-8 items-center gap-2">
              {cellIndex === 0 ? <Skeleton className="size-6 shrink-0 rounded-full" /> : null}
              <Skeleton className={`h-3.5 ${cellWidth}`} />
            </span>
          </TableCell>
        ))}
      </TableRow>
    ))}
  </ListTable>
);
