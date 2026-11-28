import { Button } from '@cargo-ai/ui/primitives/button';
import { countPages } from '@/lib/format';

type PageControlsProps = {
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  onChange: (pageNumber: number) => void;
};

export const PageControls = ({ pageNumber, pageSize, totalCount, onChange }: PageControlsProps) => {
  const pageCount = countPages(totalCount, pageSize);
  const firstRow = totalCount === 0 ? 0 : (pageNumber - 1) * pageSize + 1;
  const lastRow = Math.min(pageNumber * pageSize, totalCount);

  return (
    <nav
      aria-label="Pages"
      className="flex items-center justify-between gap-3 pt-3 text-sm text-muted-foreground"
    >
      <span className="tabular-nums">
        {firstRow}–{lastRow} of {totalCount}
      </span>
      <div className="flex items-center gap-2">
        <span className="tabular-nums max-sm:hidden">
          Page {pageNumber} of {pageCount}
        </span>
        <Button
          size="sm"
          variant="outline"
          disabled={pageNumber <= 1}
          onClick={() => onChange(pageNumber - 1)}
        >
          Previous
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={pageNumber >= pageCount}
          onClick={() => onChange(pageNumber + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
};
