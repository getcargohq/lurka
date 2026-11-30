import { cn } from '@cargo-ai/ui/lib/utils';

const typeSafePath =
  'M7.531.063a.47.47 0 0 1 .47 0l.008.005 3.64 2.1a.47.47 0 0 1 .236.407v3.942l3.412 1.97a.47.47 0 0 1 .234.407v8.425a.47.47 0 0 1-.235.406l-.002.002-7.296 4.21a.47.47 0 0 1-.47 0l-3.643-2.112-.061-.043a.47.47 0 0 1-.172-.333v-3.966L.233 13.507A.47.47 0 0 1 0 13.1V4.676a.47.47 0 0 1 .235-.407zM5.06 19.42l2.704 1.568 6.36-3.67-2.708-1.564zM8.236 9.165v3.941l-.001.031a.47.47 0 0 1-.292.404L4.59 15.483v3.123l6.356-3.665V7.6zm3.65 5.776 2.706 1.564v-7.34l-2.707-1.564zm-10.477-1.84 2.71 1.569 2.704-1.567-2.63-1.52-.073-.041zm-.47-8.154v7.341l2.712-1.56V6.782a.47.47 0 0 1 .235-.407l3.41-1.965V1.282zm3.651 5.782 2.707 1.56V9.164L4.59 7.6zm.47-3.946 2.706 1.569 2.706-1.567-2.706-1.561zM8.234 4.41l2.71 1.56V2.847l-2.71-1.565z';

type TypeSafeNameProps = {
  className?: string;
};

/** TypeSafe's mark and name, in the text colour: the partner whose Jev model sorts people. */
export const TypeSafeName = ({ className }: TypeSafeNameProps) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 font-semibold whitespace-nowrap text-foreground',
      className
    )}
  >
    <svg viewBox="0 0 15.532 22" className="h-3.5 w-auto shrink-0" aria-hidden="true">
      <path fill="currentColor" fillRule="evenodd" clipRule="evenodd" d={typeSafePath} />
    </svg>
    TypeSafe
  </span>
);

/** "Sorted by TypeSafe", the credit every answer carries. */
export const SortedByTypeSafe = ({ className }: TypeSafeNameProps) => (
  <span className={cn('inline-flex items-center gap-1.5 text-muted-foreground', className)}>
    Sorted by <TypeSafeName />
  </span>
);

/** TypeSafe's mark alone, in the surrounding text colour: for a window's title bar. */
export const TypeSafeIcon = ({ className }: TypeSafeNameProps) => (
  <svg viewBox="0 0 15.532 22" className={cn('h-3 w-auto shrink-0', className)} aria-hidden="true">
    <path fill="currentColor" fillRule="evenodd" clipRule="evenodd" d={typeSafePath} />
  </svg>
);

/** "Sorted by Jev from TypeSafe": the credit under the home page's paste box. */
export const SortedByJev = ({ className }: TypeSafeNameProps) => (
  <span className={cn('inline-flex items-center gap-1.5 text-muted-foreground', className)}>
    Sorted by <b className="font-semibold text-foreground">Jev</b> from <TypeSafeName />
  </span>
);
