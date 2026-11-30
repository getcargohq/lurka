'use client';

import { describeCheckedAge } from '@/lib/format';

type CheckedAgeProps = {
  judgedAt: string;
  now: number;
};

/** When the post was last checked, in words, with the exact local time on hover and for readers. */
export const CheckedAge = ({ judgedAt, now }: CheckedAgeProps) => {
  const label = describeCheckedAge(judgedAt, now);
  const exact = new Date(judgedAt).toLocaleString();
  return (
    // The exact time is the reader's local time, which the server cannot know.
    <time
      dateTime={judgedAt}
      title={exact}
      className="text-sm text-muted-foreground"
      suppressHydrationWarning
    >
      {label}
      <span className="sr-only" suppressHydrationWarning>
        , {exact}
      </span>
    </time>
  );
};
