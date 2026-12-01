import { cn } from '@cargo-ai/ui/lib/utils';
import type { ReactNode } from 'react';
import { PAGE_COLUMN } from '@/lib/styles';
import { StickyColumn } from '@/product/StickyColumn';

type AnswerColumnsProps = {
  /** The post and the statement: pinned on a computer when it fits on the public page, while in
   * the app it scrolls with the page, because the people table under it is the app's content. */
  left: ReactNode;
  /** The frame of windows. */
  right: ReactNode;
  /** In the app the page frame already sets the width and padding. */
  isInApp?: boolean;
  /** One line for screen readers on where the read stands, announced when it changes. */
  status?: string;
};

/**
 * Every post page's layout, read, reading, waiting or stopped, public or in the app: the
 * statement on the left and the frame on the right, stacked on a phone.
 */
export const AnswerColumns = ({ left, right, isInApp = false, status }: AnswerColumnsProps) => (
  <section
    className={cn(
      'grid items-start gap-8 md:grid-cols-12 md:gap-10 lg:gap-12',
      isInApp === true ? 'py-2' : `${PAGE_COLUMN} pt-2 pb-16 md:pt-8`
    )}
  >
    {isInApp === true ? (
      <div className="min-w-0 md:col-span-6">{left}</div>
    ) : (
      <StickyColumn>{left}</StickyColumn>
    )}
    {status !== undefined ? (
      <p role="status" className="sr-only">
        {status}
      </p>
    ) : null}
    <div className="min-w-0 md:col-span-6">{right}</div>
  </section>
);
