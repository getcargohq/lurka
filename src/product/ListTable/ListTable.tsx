import { Table, TableBody, TableHead, TableHeader, TableRow } from '@cargo-ai/ui/primitives/table';
import type { ReactNode } from 'react';

type ListTableProps = {
  columns: string[];
  children: ReactNode;
  emptyMessage?: string;
  isEmpty?: boolean;
};

export const ListTable = ({ columns, children, emptyMessage, isEmpty }: ListTableProps) => (
  <div className="overflow-hidden rounded-2xl border bg-card">
    <Table>
      <TableHeader>
        <TableRow>
          {columns.map((column) => (
            <TableHead key={column} className="text-muted-foreground">
              {column}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>{children}</TableBody>
    </Table>
    {isEmpty === true ? <p className="p-6 text-sm text-muted-foreground">{emptyMessage}</p> : null}
  </div>
);
