import { cn } from '@cargo-ai/ui/lib/utils';

/** A ring and its centre: the people a post reached, and the few who matter. */
const markPath =
  'M12 2.5a9.5 9.5 0 1 1 0 19a9.5 9.5 0 0 1 0-19zm0 2.9a6.6 6.6 0 1 0 0 13.2a6.6 6.6 0 0 0 0-13.2zm0 3.3a3.3 3.3 0 1 1 0 6.6a3.3 3.3 0 0 1 0-6.6z';

type RealreachMarkProps = {
  className?: string;
  /** On a square that inverts with the theme, where the mark stands for the workspace. */
  isTiled?: boolean;
};

/** Realreach's mark in the text colour, so it inverts with the theme, as Olna's does. */
export const RealreachMark = ({ className, isTiled = false }: RealreachMarkProps) => {
  if (isTiled === true) {
    return (
      <span
        className={cn(
          'grid size-8 shrink-0 place-items-center rounded-lg bg-foreground text-background',
          className
        )}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
          <path d={markPath} fill="currentColor" fillRule="evenodd" />
        </svg>
      </span>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn('size-6 shrink-0 text-foreground', className)}
      aria-hidden="true"
    >
      <path d={markPath} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
};
