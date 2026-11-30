import { cn } from '@cargo-ai/ui/lib/utils';
import type { ReactNode } from 'react';
import { pageColumn } from '@/product/PageColumn';
import { StickyColumn } from '@/product/StickyColumn';

type AnswerColumnsProps = {
  /** The post and the statement: pinned on a computer when it fits on the public page, while in
   * the app it scrolls with the page, because the people table under it is the app's content. */
  left: ReactNode;
  /** The frame of windows. */
  right: ReactNode;
  /** In the app the page frame already sets the width and padding. */
  isInApp?: boolean;
  /** While a read runs, for assistive tech: the region updates itself. */
  isBusy?: boolean;
};

/**
 * Every post page's layout, read, reading, waiting or stopped, public or in the app: the
 * statement on the left and the frame on the right, stacked on a phone.
 */
export const AnswerColumns = ({
  left,
  right,
  isInApp = false,
  isBusy = false
}: AnswerColumnsProps) => (
  <section
    aria-live={isBusy === true ? 'polite' : undefined}
    aria-busy={isBusy === true ? true : undefined}
    className={cn(
      'grid items-start gap-8 md:grid-cols-12 md:gap-10 lg:gap-12',
      isInApp === true ? 'py-2' : `${pageColumn} pt-2 pb-40 md:pt-8 md:pb-16`
    )}
  >
    {isInApp === true ? (
      <div className="min-w-0 md:col-span-6">{left}</div>
    ) : (
      <StickyColumn>{left}</StickyColumn>
    )}
    <div className="min-w-0 md:col-span-6">{right}</div>
  </section>
);
