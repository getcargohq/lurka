import { cn } from '@cargo-ai/ui/lib/utils';
import { TypeSafeIcon } from '@/product/Brand';
import { ProgressBar } from '@/product/ProgressBar';
import { Window } from '@/product/Window';
import type { JevRow } from '@/types';

type JevWindowProps = {
  line: string;
  /** How full the bar is, from 0 to 1. */
  share: number;
  rows: JevRow[];
  rowsLabel: string;
};

/** Rows under the bar: always this many, so the window keeps its height from reading to done. */
const ROW_COUNT = 3;
const EMPTY_ROWS = ['first', 'second', 'third'];

/** TypeSafe's Jev at work: one line on where it is, the bar, and the latest few rows. */
export const JevWindow = ({ line, share, rows, rowsLabel }: JevWindowProps) => {
  const shown = rows.slice(-ROW_COUNT);
  return (
    <Window label="Jev 1.0" icon={<TypeSafeIcon className="h-2.75" />}>
      <p className="mb-2 truncate text-sm font-semibold">{line}</p>
      <ProgressBar share={share} />
      <ul className="mt-2.5 flex flex-col gap-1" aria-label={rowsLabel}>
        {shown.map((row) => (
          <li
            key={row.key}
            className="flex h-5 animate-in items-baseline justify-between gap-3 fade-in motion-reduce:animate-none"
          >
            <span className="min-w-0 truncate text-secondary-foreground">{row.text}</span>
            <span
              className={cn(
                'shrink-0 tabular-nums',
                row.isBuyer === true ? 'font-semibold text-buyer-text' : 'text-muted-foreground'
              )}
            >
              {row.value}
            </span>
          </li>
        ))}
        {EMPTY_ROWS.slice(0, ROW_COUNT - shown.length).map((key) => (
          <li key={key} className="h-5" aria-hidden="true" />
        ))}
      </ul>
    </Window>
  );
};
