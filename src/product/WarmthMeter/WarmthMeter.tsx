import { cn } from '@cargo-ai/ui/lib/utils';

type WarmthMeterProps = {
  warmth: number;
  /** A wider bar, for cards. */
  isWide?: boolean;
  hasNumber?: boolean;
};

/** Warmth as a pink bar and its number, so it never reads by colour alone. */
export const WarmthMeter = ({ warmth, isWide = false, hasNumber = true }: WarmthMeterProps) => (
  <span className="inline-flex items-center gap-2" title={`Warmth ${warmth} of 100`}>
    <span className="sr-only">Warmth {warmth} of 100</span>
    <span
      aria-hidden="true"
      className={cn(
        'h-1 overflow-hidden rounded-full bg-buyer-track',
        isWide === true ? 'w-28' : 'w-16'
      )}
    >
      <span className="block h-full rounded-full bg-buyer" style={{ width: `${warmth}%` }} />
    </span>
    {hasNumber === true ? (
      <span
        aria-hidden="true"
        className="w-6 text-right text-xs text-muted-foreground tabular-nums"
      >
        {warmth}
      </span>
    ) : null}
  </span>
);
