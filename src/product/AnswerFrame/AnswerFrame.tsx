import type { ReactNode } from 'react';
import { getStringSeed } from '@/lib/pixelArt';
import { PixelSky } from '@/product/PixelSky';

type AnswerFrameProps = {
  /** The post the sky is drawn for, so a post keeps its sky from reading to answer. */
  postID: string;
  children: ReactNode;
};

/**
 * The right half of an answer page, read or reading: the windows stacked on the post's sky in an
 * ink frame that hugs them, the same padding on every side.
 */
export const AnswerFrame = ({ postID, children }: AnswerFrameProps) => (
  <div className="relative isolate flex min-w-0 flex-col gap-4 overflow-hidden border-2 border-window-edge bg-secondary p-3.5 shadow-window-lg md:gap-5 md:p-6">
    <PixelSky seed={11 + (getStringSeed(postID) % 40)} className="-z-10" />
    {children}
  </div>
);

/** How the answer and reading pages split the column: the statement left, the frame right. */
export const answerGrid =
  'grid items-start gap-8 pt-2 pb-40 md:grid-cols-12 md:gap-10 md:pt-8 md:pb-16 lg:gap-12';
export const answerRight = 'min-w-0 md:col-span-6';
