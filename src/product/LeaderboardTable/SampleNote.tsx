import { Badge } from '@cargo-ai/ui/primitives/badge';
import type { Leaderboard } from '@/types';

/** Says plainly when the table is sample data. */
export const SampleNote = ({ board }: { board: Leaderboard }) =>
  board.isSample === true ? (
    <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
      <Badge variant="outline">Sample</Badge>
      {board.note}
    </p>
  ) : null;
