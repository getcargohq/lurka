import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@cargo-ai/ui/primitives/table';
import { formatCount } from '@/lib/format';
import { formatRate, LOOP_STEPS } from '@/lib/loopStats';
import { PAGE_COLUMN } from '@/lib/styles';
import type { LoopDay } from '@/types';

/** The share loop per UTC day: each step's count, and how many checks led to a share or an unlock. */
export const LoopStats = ({ days }: { days: LoopDay[] }) => (
  <section className={`${PAGE_COLUMN} flex flex-col gap-6 pt-6 pb-16 md:pt-10`}>
    <div className="flex flex-col gap-2">
      <h1 className="text-3xl font-semibold tracking-tight">The loop</h1>
      <p className="text-sm text-secondary-foreground">
        Per UTC day. Clicks are counted as they happen; posts unlocked counts reads started in a
        signed-in workspace.
      </p>
    </div>
    <div className="overflow-x-auto rounded-2xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4 text-muted-foreground">Day</TableHead>
            {LOOP_STEPS.map((step) => (
              <TableHead key={step.event} className="text-right text-muted-foreground">
                {step.label}
              </TableHead>
            ))}
            <TableHead className="text-right text-muted-foreground">Shared</TableHead>
            <TableHead className="pr-4 text-right text-muted-foreground">Unlocked</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {days.map(({ day, counts }) => (
            <TableRow key={day}>
              <TableCell className="pl-4 font-medium tabular-nums">{day}</TableCell>
              {LOOP_STEPS.map((step) => (
                <TableCell key={step.event} className="text-right tabular-nums">
                  {formatCount(counts[step.event])}
                </TableCell>
              ))}
              <TableCell className="text-right tabular-nums">
                {formatRate(counts.shareClicked, counts.checked)}
              </TableCell>
              <TableCell className="pr-4 text-right tabular-nums">
                {formatRate(counts.unlocked, counts.checked)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  </section>
);
