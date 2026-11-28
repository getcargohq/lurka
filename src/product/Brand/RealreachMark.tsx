import { cn } from '@cargo-ai/ui/lib/utils';

/** A ring and its centre: the people a post reached, and the few who matter. */
const markPath =
  'M12 2a10 10 0 1 1 0 20a10 10 0 0 1 0-20zm0 4.5a5.5 5.5 0 1 0 0 11a5.5 5.5 0 0 0 0-11zm0 3.3a2.2 2.2 0 1 1 0 4.4a2.2 2.2 0 0 1 0-4.4z';

type RealreachMarkProps = {
  className?: string;
  /** On an ink square, where the mark stands for the app in the sidebar. */
  isTiled?: boolean;
};

/** Realreach's mark in the text colour, so it inverts with the theme. */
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
        <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
          <path d={markPath} fill="currentColor" fillRule="evenodd" />
        </svg>
      </span>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={cn('size-5.5 shrink-0', className)} aria-hidden="true">
      <path d={markPath} fill="currentColor" fillRule="evenodd" />
    </svg>
  );
};
