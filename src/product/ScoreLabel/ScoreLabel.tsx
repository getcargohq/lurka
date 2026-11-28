import { cn } from '@cargo-ai/ui/lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '@cargo-ai/ui/primitives/tooltip';
import type { ScoreBand } from '@/types';

type ScoreLabelProps = {
  band: ScoreBand;
  keyFactors?: string[];
  score?: number;
};

const filledBarCounts = { Excellent: 4, Good: 3, Fair: 2, 'Not a fit': 1 };
// Black and white: the number of bars says how good, not a colour.
const barColors = {
  Excellent: 'bg-foreground',
  Good: 'bg-foreground',
  Fair: 'bg-muted-foreground',
  'Not a fit': 'bg-faint'
};
const barHeights = ['h-1', 'h-1.5', 'h-2', 'h-2.5'];

const ScoreBars = ({ band, score }: ScoreLabelProps) => (
  <span className="inline-flex items-center gap-2 whitespace-nowrap">
    <span className="flex items-end gap-0.5" aria-hidden="true">
      {barHeights.map((barHeight, barIndex) => (
        <span
          key={barHeight}
          className={cn(
            'w-1 rounded-sm',
            barHeight,
            barIndex < filledBarCounts[band] ? barColors[band] : 'bg-border'
          )}
        />
      ))}
    </span>
    <span>{band}</span>
    {score === undefined ? null : (
      <span className="text-muted-foreground tabular-nums">{score}</span>
    )}
  </span>
);

export const ScoreLabel = ({ band, keyFactors = [], score }: ScoreLabelProps) => {
  if (keyFactors.length === 0) return <ScoreBars band={band} score={score} />;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="cursor-default">
          <ScoreBars band={band} score={score} />
        </span>
      </TooltipTrigger>
      <TooltipContent>
        <p className="font-medium">Why {band.toLowerCase()}</p>
        <ul className="mt-1 space-y-0.5">
          {keyFactors.map((factor) => (
            <li key={factor}>{factor}</li>
          ))}
        </ul>
      </TooltipContent>
    </Tooltip>
  );
};
