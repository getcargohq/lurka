import type { Ref } from 'react';

type ProgressBarProps = {
  /** How full, from 0 to 1, for a bar React draws. */
  share?: number;
  /** For a bar an animation fills itself, through `transform: scaleX(…)`. */
  barRef?: Ref<HTMLSpanElement>;
};

/** Jev's block progress bar: an ink fill in an ink frame. */
export const ProgressBar = ({ share = 0, barRef }: ProgressBarProps) => (
  <span className="relative block h-3 overflow-hidden border border-window-edge bg-card">
    <span
      ref={barRef}
      className="absolute inset-0 block origin-left bg-foreground transition-transform duration-700 motion-reduce:transition-none"
      style={{ transform: `scaleX(${Math.max(0, Math.min(1, share)).toFixed(3)})` }}
    />
  </span>
);
