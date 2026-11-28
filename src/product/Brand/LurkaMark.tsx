import { cn } from '@cargo-ai/ui/lib/utils';
import { lurkaEye, lurkaEyes, lurkaSpot } from '@/lib/brandMark';

const sizes = { sm: 'size-6 rounded-md', md: 'size-8 rounded-lg' };

type LurkaMarkProps = {
  size?: keyof typeof sizes;
  className?: string;
};

/** Lurka's mark: white eyes on a dark tile in both themes, with a pink dot for someone spotted. */
export const LurkaMark = ({ size = 'md', className }: LurkaMarkProps) => (
  <span
    className={cn(
      'grid shrink-0 place-items-center bg-foreground text-background dark:bg-card dark:text-foreground dark:ring-1 dark:ring-border',
      sizes[size],
      className
    )}
    aria-hidden="true"
  >
    <svg viewBox="0 0 24 24" className="size-full" aria-hidden="true">
      {lurkaEyes.map((eye) => (
        <g key={eye.cx}>
          <ellipse cx={eye.cx} cy={eye.cy} rx={lurkaEye.rx} ry={lurkaEye.ry} fill="currentColor" />
          <circle
            cx={eye.cx + lurkaEye.pupilOffsetX}
            cy={eye.cy + lurkaEye.pupilOffsetY}
            r={lurkaEye.pupilRadius}
            className="fill-foreground dark:fill-card"
          />
        </g>
      ))}
      <circle
        cx={lurkaSpot.cx}
        cy={lurkaSpot.cy}
        r={lurkaSpot.r}
        strokeWidth={lurkaSpot.outline}
        className="fill-buyer stroke-foreground dark:stroke-card"
      />
    </svg>
  </span>
);
