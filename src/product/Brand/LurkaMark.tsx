import { cn } from '@cargo-ai/ui/lib/utils';
import { LURKA_EYE, LURKA_EYES, LURKA_SPOT } from '@/lib/brandMark';

const SIZES = { sm: 'size-6 rounded-md', md: 'size-8 rounded-lg' };

type LurkaMarkProps = {
  size?: keyof typeof SIZES;
  className?: string;
};

/** Lurka's mark: white eyes on a dark tile in both themes, with a pink dot for someone spotted. */
export const LurkaMark = ({ size = 'md', className }: LurkaMarkProps) => (
  <span
    className={cn(
      'grid shrink-0 place-items-center bg-foreground text-background dark:bg-card dark:text-foreground dark:ring-1 dark:ring-border',
      SIZES[size],
      className
    )}
    aria-hidden="true"
  >
    <svg viewBox="0 0 24 24" className="size-full" aria-hidden="true">
      {LURKA_EYES.map((eye) => (
        <g key={eye.cx}>
          <ellipse
            cx={eye.cx}
            cy={eye.cy}
            rx={LURKA_EYE.rx}
            ry={LURKA_EYE.ry}
            fill="currentColor"
          />
          <circle
            cx={eye.cx + LURKA_EYE.pupilOffsetX}
            cy={eye.cy + LURKA_EYE.pupilOffsetY}
            r={LURKA_EYE.pupilRadius}
            className="fill-foreground dark:fill-card"
          />
        </g>
      ))}
      <circle
        cx={LURKA_SPOT.cx}
        cy={LURKA_SPOT.cy}
        r={LURKA_SPOT.r}
        strokeWidth={LURKA_SPOT.outline}
        className="fill-buyer stroke-foreground dark:stroke-card"
      />
    </svg>
  </span>
);
